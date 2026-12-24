//! Casca do Ikariam Oracle.
//!
//! Uma janela com até três webviews filhas:
//! - `panel`: interface local do Oracle (React). Única webview autorizada a chamar comandos.
//! - `lobby`: lobby oficial da Gameforge. Fica vivo e oculto em segundo plano após entrar no mundo.
//! - `game`: servidor do mundo aberto a partir do lobby via `NewWindowRequested::SetNewWindow`,
//!   preservando `window.opener` sem abrir uma segunda janela solta.
//!
//! Todas as webviews do jogo compartilham o mesmo perfil isolado (`game-profile`) e não
//! têm ponte de dados com o painel (ver DECISIONS.md D-003).

use std::sync::Mutex;
use serde::Serialize;
use tauri::{
    webview::{NewWindowResponse, PageLoadEvent, WebviewBuilder},
    window::{Color, WindowBuilder},
    AppHandle, Emitter, LogicalPosition, LogicalSize, Manager, State, Url, Webview, WebviewUrl,
};
use tauri_plugin_opener::OpenerExt;

const LOBBY_URL: &str = "https://lobby.ikariam.gameforge.com/pt_BR/";
const MAIN_WINDOW: &str = "main";
const PANEL: &str = "panel";
const LOBBY: &str = "lobby";
const GAME: &str = "game";
const BG: Color = Color(7, 11, 22, 255);

#[derive(Clone, Copy)]
struct Bounds {
    x: f64,
    y: f64,
    width: f64,
    height: f64,
}

#[derive(Clone, Copy, PartialEq, Eq)]
enum ActiveView {
    None,
    Lobby,
    Game,
}

struct ShellState {
    bounds: Mutex<Bounds>,
    active: Mutex<ActiveView>,
    passive_reader: Mutex<bool>,
}

#[derive(Clone, Serialize)]
#[serde(rename_all = "camelCase")]
struct GamePage {
    url: String,
    loading: bool,
}

#[derive(Clone, Serialize)]
#[serde(rename_all = "camelCase")]
struct GameTitle {
    title: String,
}

#[cfg(windows)]
std::thread_local! {
    static GAME_CORE: std::cell::RefCell<Option<webview2_com::Microsoft::Web::WebView2::Win32::ICoreWebView2>> =
        const { std::cell::RefCell::new(None) };
}

/// Garante que só o painel do Oracle consegue chamar comandos da casca.
fn ensure_panel(caller: &Webview) -> Result<(), String> {
    if caller.label() == PANEL {
        Ok(())
    } else {
        Err("comando não permitido para esta webview".into())
    }
}

/// Servidores de jogo ativos (ex.: s82-br.ikariam.gameforge.com), excluindo lobby/fórum.
fn is_active_world_server(url: &Url) -> bool {
    match url.host_str() {
        Some(host) => {
            host.ends_with(".ikariam.gameforge.com")
                && !host.starts_with("lobby.")
                && !host.starts_with("forum.")
                && !host.starts_with("board.")
        }
        None => false,
    }
}

const PASSIVE_READ_JS: &str = r#"(function(){
  try {
    var num = function(sel) {
      var el = document.querySelector(sel);
      if (!el) return null;
      var txt = (el.textContent || '').replace(/[^\d-]/g, '');
      if (!txt) return null;
      var n = parseInt(txt, 10);
      return isNaN(n) ? null : n;
    };
    var txt = function(sel) {
      var el = document.querySelector(sel);
      return el ? (el.textContent || '').trim() : null;
    };
    var cityId = null;
    var cityName = txt('#js_citySelectContainer .dropDownButton');
    var gold = num('#js_GlobalMenu_gold');
    var goldNet = null;
    var calcTxt = txt('#js_GlobalMenu_gold_Calculation');
    if (calcTxt && calcTxt.indexOf('%') === -1) {
      var parsedCalc = parseFloat(calcTxt.replace(/[^\d.,-]/g, '').replace(',', '.'));
      if (!isNaN(parsedCalc)) goldNet = Math.round(parsedCalc);
    }
    var goldIncome = null;
    var goldScientists = null;
    var goldUpkeep = null;
    var wood = num('#js_GlobalMenu_wood');
    var wine = num('#js_GlobalMenu_wine');
    var marble = num('#js_GlobalMenu_marble');
    var crystal = num('#js_GlobalMenu_crystal');
    var sulphur = num('#js_GlobalMenu_sulphur');
    var citizens = num('#js_GlobalMenu_citizens');
    var population = num('#js_GlobalMenu_population');
    var m = (typeof ikariam !== 'undefined' && ikariam && ikariam.model) ? ikariam.model : null;
    var allCities = [];
    var netRates = null;
    var warehouseCap = null;
    if (m) {
      if (typeof m.income === 'number') goldIncome = Math.round(m.income);
      if (typeof m.scientistsUpkeep === 'number') goldScientists = Math.round(m.scientistsUpkeep);
      if (typeof m.upkeep === 'number') goldUpkeep = Math.round(m.upkeep);
      if (goldNet === null && goldIncome !== null) {
        goldNet = Math.round(goldIncome - (goldScientists || 0) - (goldUpkeep || 0));
      }
      if (m.maxResources && typeof m.maxResources.resource === 'number') {
        warehouseCap = Math.round(m.maxResources.resource);
      }
      if (m.relatedCityData) {
        if (m.relatedCityData.selectedCity) {
          var cid = m.relatedCityData.selectedCity;
          cityId = String(cid);
          if (m.relatedCityData[cid] && m.relatedCityData[cid].name) {
            cityName = String(m.relatedCityData[cid].name);
          }
        }
        var keys = Object.keys(m.relatedCityData);
        for (var k = 0; k < keys.length; k++) {
          var item = m.relatedCityData[keys[k]];
          if (item && typeof item === 'object' && item.id && item.name && item.relationship === 'ownCity') {
            allCities.push({
              id: String(item.id),
              name: String(item.name),
              tradegood: item.tradegood ? String(item.tradegood) : null,
              coords: item.coords ? String(item.coords) : null
            });
          }
        }
      }
      if (typeof m.resourceProduction === 'number' || typeof m.producedTradegood === 'number') {
        var tg = m.producedTradegood ? Math.round(m.producedTradegood * 3600) : 0;
        var wd = m.resourceProduction ? Math.round(m.resourceProduction * 3600) : 0;
        var wineUse = m.wineSpendings ? Math.round(m.wineSpendings) : 0;
        netRates = {
          wood: wd,
          wine: (m.tradegoodTarget === '1' ? tg : 0) - wineUse,
          marble: m.tradegoodTarget === '2' ? tg : 0,
          crystal: m.tradegoodTarget === '3' ? tg : 0,
          sulphur: m.tradegoodTarget === '4' ? tg : 0
        };
      }
    }
    var buildings = [];
    var locs = document.querySelectorAll('#locations .building');
    for (var i = 0; i < locs.length; i++) {
      var b = locs[i];
      var cls = b.className || '';
      var lvlMatch = cls.match(/level(\d+)/);
      var posMatch = (b.id || '').match(/position(\d+)/);
      var titleEl = b.querySelector('a[title]');
      var typeMatch = cls.match(/\b(townHall|academy|warehouse|depot|tavern|palace|governorResidence|barracks|shipyard|wall|workshop|carpenter|forester|stonemason|winegrower|alchemist|optician|fireworker|port|branchOffice|embassy|museum|safehouse|temple|pirateFortress|shrine)\b/);
      if (lvlMatch) {
        buildings.push({
          position: posMatch ? parseInt(posMatch[1], 10) : i,
          buildingType: typeMatch ? typeMatch[1] : null,
          title: titleEl ? titleEl.getAttribute('title') : cls,
          level: parseInt(lvlMatch[1], 10)
        });
      }
    }
    var researches = [];
    var resEls = document.querySelectorAll('#researchAdvisor .researchType, .researchInfo .researchName, #js_ResearchAdvisorCurrResearchName');
    for (var r = 0; r < resEls.length; r++) {
      var rt = (resEls[r].textContent || '').trim();
      if (rt) researches.push(rt);
    }
    var researchPointsPerHour = num('#js_GlobalMenu_research');
    return {
      host: location.host,
      cityId: cityId,
      cityName: cityName,
      gold: gold,
      goldNet: goldNet,
      goldIncome: goldIncome,
      goldScientists: goldScientists,
      goldUpkeep: goldUpkeep,
      warehouseCapacity: warehouseCap,
      resources: { wood: wood, wine: wine, marble: marble, crystal: crystal, sulphur: sulphur },
      netRates: netRates,
      allCities: allCities,
      citizens: citizens,
      population: population,
      buildings: buildings,
      researches: researches,
      researchPointsPerHour: researchPointsPerHour
    };
  } catch (e) {
    return null;
  }
})()"#;

#[cfg(windows)]
fn run_passive_read(app: &AppHandle, game: &Webview) {
    use webview2_com::ExecuteScriptCompletedHandler;
    use windows::core::HSTRING;

    let Ok(url) = game.url() else { return };
    if !is_active_world_server(&url) {
        return;
    }

    let app_cb = app.clone();
    let _ = game.with_webview(move |platform| unsafe {
        let Ok(core) = platform.controller().CoreWebView2() else {
            return;
        };
        let js = HSTRING::from(PASSIVE_READ_JS);
        let _ = core.ExecuteScript(
            &js,
            &ExecuteScriptCompletedHandler::create(Box::new(move |err, raw| {
                if err.is_err() {
                    return Ok(());
                }
                if raw.is_empty() || raw == "null" {
                    return Ok(());
                }
                if let Ok(val) = serde_json::from_str::<serde_json::Value>(&raw) {
                    if !val.is_null() {
                        let _ = app_cb.emit_to(PANEL, "game://snapshot", val);
                    }
                }
                Ok(())
            })),
        );
    });
}

#[cfg(not(windows))]
fn run_passive_read(_app: &AppHandle, _game: &Webview) {}
/// (mantendo o lobby vivo e oculto), em vez de abrir popup separado.
fn should_open_in_game_webview(url: &Url) -> bool {
    match url.host_str() {
        Some(host) => {
            host.ends_with(".ikariam.gameforge.com")
                && !host.starts_with("forum.")
                && !host.starts_with("board.")
        }
        None => false,
    }
}

fn place(webview: &Webview, b: Bounds) -> Result<(), String> {
    webview
        .set_position(LogicalPosition::new(b.x, b.y))
        .map_err(|e| e.to_string())?;
    webview
        .set_size(LogicalSize::new(b.width.max(1.0), b.height.max(1.0)))
        .map_err(|e| e.to_string())
}

fn apply_game_profile(
    app: &AppHandle,
    mut builder: WebviewBuilder<tauri::Wry>,
) -> WebviewBuilder<tauri::Wry> {
    if let Ok(local_dir) = app.path().app_local_data_dir() {
        let profile_dir = local_dir.join("game-profile");
        if std::fs::create_dir_all(&profile_dir).is_ok() {
            builder = builder.data_directory(profile_dir);
        }
    }
    builder
}

fn active_webview(app: &AppHandle, state: &ShellState) -> Result<Webview, String> {
    let active = *state.active.lock().unwrap();
    match active {
        ActiveView::Game => app
            .get_webview(GAME)
            .ok_or_else(|| "o mundo ainda não foi aberto".to_string()),
        ActiveView::Lobby => app
            .get_webview(LOBBY)
            .ok_or_else(|| "o lobby ainda não foi aberto".to_string()),
        ActiveView::None => Err("o jogo ainda não foi aberto".to_string()),
    }
}

/// Pré-cria a webview `game` (oculta, em `about:blank`) com o mesmo perfil WebView2 do lobby,
/// permitindo entregá-la a `SetNewWindow` quando o lobby abrir um mundo.
fn ensure_game_slot(app: &AppHandle, window: &tauri::Window, bounds: Bounds) -> Result<(), String> {
    if app.get_webview(GAME).is_some() {
        return Ok(());
    }

    let app_load = app.clone();
    let app_title = app.clone();
    let app_popup = app.clone();

    let mut builder = WebviewBuilder::new(GAME, WebviewUrl::External("about:blank".parse().unwrap()))
        .background_color(BG)
        .on_navigation(|u| matches!(u.scheme(), "https" | "http" | "about" | "blob" | "data"))
        .on_page_load(move |wv, payload| {
            let state = app_load.state::<ShellState>();
            if *state.active.lock().unwrap() == ActiveView::Game {
                let loading = matches!(payload.event(), PageLoadEvent::Started);
                let _ = app_load.emit_to(
                    PANEL,
                    "game://page",
                    GamePage {
                        url: payload.url().to_string(),
                        loading,
                    },
                );
                if !loading && *state.passive_reader.lock().unwrap() {
                    run_passive_read(&app_load, &wv);
                }
            }
        })
        .on_document_title_changed(move |_wv, title| {
            let state = app_title.state::<ShellState>();
            if *state.active.lock().unwrap() == ActiveView::Game {
                let _ = app_title.emit_to(PANEL, "game://title", GameTitle { title });
            }
        })
        .on_new_window(move |u, _features| {
            if should_open_in_game_webview(&u) {
                let app = app_popup.clone();
                tauri::async_runtime::spawn(async move {
                    if let Some(game) = app.get_webview(GAME) {
                        let _ = game.navigate(u);
                    }
                });
                NewWindowResponse::Deny
            } else {
                NewWindowResponse::Allow
            }
        });

    builder = apply_game_profile(app, builder);

    let game = window
        .add_child(
            builder,
            LogicalPosition::new(bounds.x, bounds.y),
            LogicalSize::new(bounds.width.max(1.0), bounds.height.max(1.0)),
        )
        .map_err(|e| e.to_string())?;

    let _ = game.hide();

    #[cfg(windows)]
    {
        let _ = game.with_webview(|platform| unsafe {
            if let Ok(core) = platform.controller().CoreWebView2() {
                GAME_CORE.with(|cell| {
                    *cell.borrow_mut() = Some(core);
                });
            }
        });
    }

    Ok(())
}

#[cfg(windows)]
fn attach_lobby_new_window(lobby: &Webview, app: &AppHandle) {
    use webview2_com::{take_pwstr, NewWindowRequestedEventHandler};
    use windows::core::PWSTR;

    let app = app.clone();
    let _ = lobby.with_webview(move |platform| unsafe {
        let Ok(core) = platform.controller().CoreWebView2() else {
            return;
        };
        let mut token: i64 = 0;
        let _ = core.add_NewWindowRequested(
            &NewWindowRequestedEventHandler::create(Box::new(move |_sender, args| {
                let Some(args) = args else {
                    return Ok(());
                };
                let mut uri_ptr = PWSTR::null();
                args.Uri(&mut uri_ptr)?;
                let uri = take_pwstr(uri_ptr);

                let Ok(url) = Url::parse(&uri) else {
                    return Ok(());
                };
                if !should_open_in_game_webview(&url) {
                    // Popups externos (ex.: login Google) continuam abrindo normalmente.
                    return Ok(());
                }

                let target_core = GAME_CORE.with(|cell| cell.borrow().clone());
                let Some(target_core) = target_core else {
                    return Ok(());
                };

                // Entrega a webview `game` diretamente para o WebView2 preservar `window.opener`
                // e o vínculo com o lobby oculto em segundo plano.
                args.SetNewWindow(&target_core)?;
                args.SetHandled(true)?;

                let state = app.state::<ShellState>();
                let bounds = *state.bounds.lock().unwrap();
                *state.active.lock().unwrap() = ActiveView::Game;

                if let Some(lobby_wv) = app.get_webview(LOBBY) {
                    let _ = lobby_wv.hide();
                }
                if let Some(game_wv) = app.get_webview(GAME) {
                    let _ = place(&game_wv, bounds);
                    let _ = game_wv.show();
                }
                let _ = app.emit_to(
                    PANEL,
                    "game://page",
                    GamePage {
                        url: uri,
                        loading: true,
                    },
                );

                Ok(())
            })),
            &mut token,
        );
    });
}

/// Abre (ou reexibe) o lobby oficial na área indicada pelo painel. Disparado por clique do usuário.
#[tauri::command]
async fn game_open(
    webview: Webview,
    app: AppHandle,
    state: State<'_, ShellState>,
    x: f64,
    y: f64,
    width: f64,
    height: f64,
) -> Result<(), String> {
    ensure_panel(&webview)?;
    let bounds = Bounds { x, y, width, height };
    *state.bounds.lock().unwrap() = bounds;

    if let Some(game) = app.get_webview(GAME) {
        if *state.active.lock().unwrap() == ActiveView::Game {
            place(&game, bounds)?;
            return game.show().map_err(|e| e.to_string());
        }
    }

    if let Some(lobby) = app.get_webview(LOBBY) {
        place(&lobby, bounds)?;
        *state.active.lock().unwrap() = ActiveView::Lobby;
        return lobby.show().map_err(|e| e.to_string());
    }

    let window = app
        .get_window(MAIN_WINDOW)
        .ok_or_else(|| "janela principal não encontrada".to_string())?;

    // Cria antes o slot oculto do mundo no mesmo perfil WebView2 do lobby.
    ensure_game_slot(&app, &window, bounds)?;

    let app_load = app.clone();
    let app_title = app.clone();

    let mut builder = WebviewBuilder::new(LOBBY, WebviewUrl::External(LOBBY_URL.parse().unwrap()))
        .background_color(BG)
        .on_navigation(|url| matches!(url.scheme(), "https" | "http" | "about" | "blob" | "data"))
        .on_page_load(move |_wv, payload| {
            let state = app_load.state::<ShellState>();
            if *state.active.lock().unwrap() == ActiveView::Lobby {
                let loading = matches!(payload.event(), PageLoadEvent::Started);
                let _ = app_load.emit_to(
                    PANEL,
                    "game://page",
                    GamePage {
                        url: payload.url().to_string(),
                        loading,
                    },
                );
            }
        })
        .on_document_title_changed(move |_wv, title| {
            let state = app_title.state::<ShellState>();
            if *state.active.lock().unwrap() == ActiveView::Lobby {
                let _ = app_title.emit_to(PANEL, "game://title", GameTitle { title });
            }
        });

    builder = apply_game_profile(&app, builder);

    let lobby = window
        .add_child(
            builder,
            LogicalPosition::new(x, y),
            LogicalSize::new(width.max(1.0), height.max(1.0)),
        )
        .map_err(|e| e.to_string())?;

    #[cfg(windows)]
    attach_lobby_new_window(&lobby, &app);

    *state.active.lock().unwrap() = ActiveView::Lobby;
    Ok(())
}

/// Reposiciona a webview ativa do jogo conforme o layout do painel.
#[tauri::command]
async fn game_set_bounds(
    webview: Webview,
    app: AppHandle,
    state: State<'_, ShellState>,
    x: f64,
    y: f64,
    width: f64,
    height: f64,
) -> Result<(), String> {
    ensure_panel(&webview)?;
    let bounds = Bounds { x, y, width, height };
    *state.bounds.lock().unwrap() = bounds;

    if let Ok(active) = active_webview(&app, &state) {
        place(&active, bounds)?;
    }
    Ok(())
}

#[tauri::command]
async fn game_set_visible(
    webview: Webview,
    app: AppHandle,
    state: State<'_, ShellState>,
    visible: bool,
) -> Result<(), String> {
    ensure_panel(&webview)?;
    let active = active_webview(&app, &state)?;
    if visible {
        let bounds = *state.bounds.lock().unwrap();
        place(&active, bounds)?;
        active.show().map_err(|e| e.to_string())
    } else {
        active.hide().map_err(|e| e.to_string())
    }
}

#[cfg(windows)]
fn history(target: &Webview, back: bool) -> Result<(), String> {
    target
        .with_webview(move |platform| unsafe {
            if let Ok(core) = platform.controller().CoreWebView2() {
                let _ = if back { core.GoBack() } else { core.GoForward() };
            }
        })
        .map_err(|e| e.to_string())
}

#[cfg(not(windows))]
fn history(_target: &Webview, _back: bool) -> Result<(), String> {
    Err("navegação de histórico só implementada no Windows".into())
}

/// Navegação manual pedida pelo usuário: back | forward | reload | home.
#[tauri::command]
async fn game_nav(
    webview: Webview,
    app: AppHandle,
    state: State<'_, ShellState>,
    action: String,
) -> Result<(), String> {
    ensure_panel(&webview)?;
    if action == "home" {
        if let Some(game) = app.get_webview(GAME) {
            let _ = game.hide();
        }
        if let Some(lobby) = app.get_webview(LOBBY) {
            let bounds = *state.bounds.lock().unwrap();
            place(&lobby, bounds)?;
            lobby.show().map_err(|e| e.to_string())?;
            *state.active.lock().unwrap() = ActiveView::Lobby;
            if let Ok(url) = lobby.url() {
                let _ = app.emit_to(
                    PANEL,
                    "game://page",
                    GamePage {
                        url: url.to_string(),
                        loading: false,
                    },
                );
            }
            return Ok(());
        }
        return Err("o lobby ainda não foi aberto".into());
    }

    let active = active_webview(&app, &state)?;
    match action.as_str() {
        "back" => history(&active, true),
        "forward" => history(&active, false),
        "reload" => active.reload().map_err(|e| e.to_string()),
        other => Err(format!("ação desconhecida: {other}")),
    }
}

/// Abre a página atual do jogo no navegador padrão do Windows (só http/https).
#[tauri::command]
async fn game_open_external(
    webview: Webview,
    app: AppHandle,
    state: State<'_, ShellState>,
) -> Result<(), String> {
    ensure_panel(&webview)?;
    let url = match active_webview(&app, &state) {
        Ok(wv) => wv.url().map_err(|e| e.to_string())?,
        Err(_) => LOBBY_URL.parse().unwrap(),
    };
    if !matches!(url.scheme(), "https" | "http") {
        return Err("endereço não pode ser aberto externamente".into());
    }
    app.opener()
        .open_url(url.as_str(), None::<&str>)
        .map_err(|e| e.to_string())
}

/// Dispara leitura passiva sob demanda na tela atual do servidor de jogo.
#[tauri::command]
async fn game_read_screen(
    webview: Webview,
    app: AppHandle,
    state: State<'_, ShellState>,
) -> Result<(), String> {
    ensure_panel(&webview)?;
    if !*state.passive_reader.lock().unwrap() {
        return Err("leitor passivo está desligado nas configurações".into());
    }
    let game = app
        .get_webview(GAME)
        .ok_or_else(|| "entre primeiro em um mundo do jogo".to_string())?;
    run_passive_read(&app, &game);
    Ok(())
}

#[tauri::command]
async fn set_passive_reader(
    webview: Webview,
    state: State<'_, ShellState>,
    enabled: bool,
) -> Result<bool, String> {
    ensure_panel(&webview)?;
    *state.passive_reader.lock().unwrap() = enabled;
    Ok(enabled)
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_updater::Builder::new().build())
        .plugin(tauri_plugin_process::init())
        .manage(ShellState {
            bounds: Mutex::new(Bounds {
                x: 0.0,
                y: 80.0,
                width: 1000.0,
                height: 780.0,
            }),
            active: Mutex::new(ActiveView::None),
            passive_reader: Mutex::new(true),
        })
        .setup(|app| {
            let window = WindowBuilder::new(app, MAIN_WINDOW)
                .title("Ikariam Oracle")
                .inner_size(1440.0, 900.0)
                .min_inner_size(1100.0, 680.0)
                .background_color(BG)
                .center()
                .build()?;

            let size = window.inner_size()?;
            window.add_child(
                WebviewBuilder::new(PANEL, WebviewUrl::App("index.html".into()))
                    .background_color(BG)
                    .auto_resize(),
                LogicalPosition::new(0.0, 0.0),
                size,
            )?;
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            game_open,
            game_set_bounds,
            game_set_visible,
            game_nav,
            game_open_external,
            game_read_screen,
            set_passive_reader
        ])
        .run(tauri::generate_context!())
        .expect("erro ao iniciar o Ikariam Oracle");
}
