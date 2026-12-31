/*
 * This file is part of BlueMap, licensed under the MIT License (MIT).
 *
 * Copyright (c) Blue (Lukas Rieger) <https://bluecolored.de>
 * Copyright (c) contributors
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in
 * all copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
 * THE SOFTWARE.
 */
import "./BlueMap";
import { MapViewer } from "./MapViewer";
import { MapControls } from "./controls/map/MapControls";
import { FreeFlightControls } from "./controls/freeflight/FreeFlightControls";
import { MathUtils, Vector3 } from "three";
import { Map as BlueMapMap } from "./map/Map";
import { alert, animate, EasingFunctions } from "./util/Utils";
import { MainMenu } from "./MainMenu";
import { loadMapLocation } from "./util/MapLocation";
import { PopupMarker } from "./PopupMarker";
import { MarkerSet } from "./markers/MarkerSet";
import { getLocalStorage, setLocalStorage } from "./Utils";
import { getViewHash } from "./util/ViewHash";
import { RevalidatingFileLoader } from "./util/RevalidatingFileLoader";
import { i18n, setLanguage } from "../i18n";
import { PlayerMarkerManager } from "./markers/PlayerMarkerManager";
import { NormalMarkerManager } from "./markers/NormalMarkerManager";
import { reactive } from "vue";

export class BlueMapApp {
  /**
   * @param rootElement {Element}
   */
  constructor(rootElement) {
    this.events = rootElement;
    this.disposed = false;
    this.pageAssets = [];

    this.mapViewer = new MapViewer(rootElement, this.events);

    this.mapControls = new MapControls(this.mapViewer.renderer.domElement, rootElement);
    this.freeFlightControls = new FreeFlightControls(this.mapViewer.renderer.domElement);

    /** @type {PlayerMarkerManager} */
    this.playerMarkerManager = null;
    /** @type {NormalMarkerManager} */
    this.markerFileManager = null;

    /** @type {{
     *      version: string,
     *      useCookies: boolean,
     *      defaultToFlatView: boolean,
     *      resolutionDefault: number,
     *      minZoomDistance: number,
     *      maxZoomDistance: number,
     *      hiresSliderMax: number,
     *      hiresSliderDefault: number,
     *      hiresSliderMin: number,
     *      lowresSliderMax: number,
     *      lowresSliderDefault: number,
     *      lowresSliderMin: number,
     *      startLocation: string,
     *      mapDataRoot: string,
     *      liveDataRoot: string,
     *      maps: string[],
     *      scripts: string[],
     *      styles: string[]
     *  }}
     **/
    this.settings = null;
    this.savedUserSettings = new Map();

    /** @type BlueMapMap[] */
    this.maps = [];
    /** @type Map<BlueMapMap> */
    this.mapsMap = new Map();

    this.lastCameraMove = 0;

    this.mainMenu = reactive(new MainMenu());

    this.appState = reactive({
      controls: {
        state: "perspective",
        mouseSensitivity: 1,
        showZoomButtons: true,
        invertMouse: false,
        pauseTileLoading: false,
      },
      menu: this.mainMenu,
      maps: [],
      theme: null,
      screenshot: {
        clipboard: true,
      },
      debug: false,
    });

    // init
    this.updateControlsSettings();
    document.addEventListener("fullscreenchange", this.fullscreenChanged);

    // popup on click
    this.popupMarkerSet = new MarkerSet("bm-popup-set");
    this.popupMarkerSet.data.toggleable = false;
    this.popupMarker = new PopupMarker("bm-popup", this.appState, this.events);
    this.popupMarkerSet.add(this.popupMarker);
    this.mapViewer.markers.add(this.popupMarkerSet);

    this.updateLoop = null;

    this.hashUpdateTimeout = null;
    this.viewAnimation = null;
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    clearTimeout(this.updateLoop);
    clearTimeout(this.hashUpdateTimeout);
    window.removeEventListener("hashchange", this.loadPageAddress);
    document.removeEventListener("fullscreenchange", this.fullscreenChanged);
    this.events.removeEventListener("bluemapCameraMoved", this.cameraMoved);
    this.events.removeEventListener("bluemapMapInteraction", this.mapInteraction);
    this.viewAnimation?.cancel();
    this.playerMarkerManager?.dispose();
    this.markerFileManager?.dispose();
    const current = this.mapViewer.map;
    this.mapViewer.dispose();
    this.mapControls.hammer.destroy();
    this.freeFlightControls.hammer.destroy();
    for (const map of this.maps) if (map !== current) map.dispose();
    this.maps = [];
    this.mapsMap.clear();
    this.appState.maps.length = 0;
    for (const asset of this.pageAssets) asset.remove();
    this.pageAssets.length = 0;
  }

  /**
   * @returns {Promise<void|never>}
   */
  async load() {
    if (this.disposed) return;
    let oldMaps = this.maps;
    this.maps = [];
    this.appState.maps.splice(0, this.appState.maps.length);
    this.mapsMap.clear();

    // load settings
    await this.getSettings();
    if (this.disposed) return;
    this.mapControls.minDistance = this.settings.minZoomDistance;
    this.mapControls.maxDistance = this.settings.maxZoomDistance;

    // load settings-styles
    if (this.settings.styles)
      for (let styleUrl of this.settings.styles) {
        let styleElement = document.createElement("link");
        styleElement.rel = "stylesheet";
        styleElement.href = styleUrl;
        alert(this.events, "Loading style: " + styleUrl, "fine");
        document.head.appendChild(styleElement);
        this.pageAssets.push(styleElement);
      }

    // unload loaded maps
    await this.mapViewer.switchMap(null);
    oldMaps.forEach((map) => map.dispose());
    if (this.disposed) return;

    // load user settings
    await this.loadUserSettings();
    if (this.disposed) return;

    // load maps
    const loaded = await this.loadMaps();
    if (this.disposed) {
      loaded.forEach((map) => map.dispose());
      return;
    }
    this.maps = loaded;
    for (let map of this.maps) {
      this.mapsMap.set(map.data.id, map);
      this.appState.maps.push(map.data);
    }

    if (!(await this.loadPageAddress())) {
      if (this.disposed) return;
      if (!this.maps.length) throw new Error("No maps are configured.");
      // A valid camera link can fail while loading the world's textures.
      // Retry the whole address once, keeping the default view as a fallback
      // only for missing or invalid addresses.
      if (this.mapViewer.data.mapState === "errored") {
        if (!(await this.loadPageAddress()) && !this.disposed)
          throw new Error("Failed to load the requested map.");
      } else {
        await this.switchMap(this.maps[0].data.id);
      }
    }

    if (this.disposed) return;
    // map position address
    window.addEventListener("hashchange", this.loadPageAddress);
    this.events.addEventListener("bluemapCameraMoved", this.cameraMoved);
    this.events.addEventListener("bluemapMapInteraction", this.mapInteraction);

    // start app update loop
    if (this.updateLoop) clearTimeout(this.updateLoop);
    this.updateLoop = setTimeout(this.update, 1000);

    // save user settings
    this.saveUserSettings();

    // load settings-scripts
    if (this.settings.scripts)
      for (let scriptUrl of this.settings.scripts) {
        let scriptElement = document.createElement("script");
        scriptElement.src = scriptUrl;
        alert(this.events, "Loading script: " + scriptUrl, "fine");
        document.body.appendChild(scriptElement);
        this.pageAssets.push(scriptElement);
      }
  }

  update = async () => {
    if (this.disposed) return;
    try {
      await this.followPlayerMarkerWorld();
    } catch (error) {
      if (!this.disposed) alert(this.events, error, "warning");
    } finally {
      if (!this.disposed) this.updateLoop = setTimeout(this.update, 1000);
    }
  };

  async followPlayerMarkerWorld() {
    /** @type {PlayerLike} */
    let player = this.mapViewer.controlsManager.controls?.data.followingPlayer;

    if (this.mapViewer.map && player) {
      if (player.foreign) {
        let matchingMap = await this.findPlayerMap(player.playerUuid);
        if (this.disposed) return;
        if (matchingMap) {
          this.mainMenu.closeAll();
          await this.switchMap(matchingMap.data.id, false);
          if (this.disposed || this.mapViewer.map !== matchingMap) return;
          let playerMarker = this.playerMarkerManager.getPlayerMarker(player.playerUuid);
          if (playerMarker && this.mapViewer.controlsManager.controls.followPlayerMarker)
            this.mapViewer.controlsManager.controls.followPlayerMarker(playerMarker);
        } else {
          if (this.mapViewer.controlsManager.controls.stopFollowingPlayerMarker)
            this.mapViewer.controlsManager.controls.stopFollowingPlayerMarker();
        }
      }
    }
  }

  async findPlayerMap(playerUuid) {
    /** @type BlueMapMap */
    let matchingMap = null;

    // search for the map that contains the player
    if (this.maps.length < 20) {
      for (let map of this.maps) {
        let playerData = await this.loadPlayerData(map);
        if (this.disposed) return null;
        if (!Array.isArray(playerData.players)) continue;
        for (let p of playerData.players) {
          if (p.uuid === playerUuid && !p.foreign) {
            matchingMap = map;
            break;
          }
        }

        if (matchingMap) break;
      }
    }

    return matchingMap;
  }

  /**
   * @param mapId {String}
   * @param resetCamera {boolean}
   * @returns {Promise<void>}
   */
  async switchMap(mapId, resetCamera = true) {
    if (this.disposed) return;
    let map = this.mapsMap.get(mapId);
    if (!map) return Promise.reject(`There is no map with the id "${mapId}" loaded!`);
    const request = (this.mapRequest = Symbol());

    if (this.playerMarkerManager) this.playerMarkerManager.dispose();
    if (this.markerFileManager) this.markerFileManager.dispose();

    await this.mapViewer.switchMap(map);
    if (this.disposed || this.mapRequest !== request || this.mapViewer.map !== map) return;

    if (resetCamera || !this.mapViewer.map.hasView(this.appState.controls.state))
      this.resetCamera();

    this.updatePageAddress();

    await Promise.all([this.initPlayerMarkerManager(), this.initMarkerFileManager()]);
  }

  resetCamera() {
    let map = this.mapViewer.map;
    let controls = this.mapViewer.controlsManager;

    if (map) {
      controls.position.set(map.data.startPos.x, 0, map.data.startPos.z);
      controls.distance = 1500;
      controls.angle = 0;
      controls.rotation = 0;
      controls.tilt = 0;
      controls.ortho = 0;
    }

    controls.controls = this.mapControls;
    this.appState.controls.state = "perspective";

    if (this.settings.defaultToFlatView && map.hasView("flat")) {
      this.setFlatView();
    } else if (!map.hasView("perspective")) {
      if (map.hasView("flat")) this.setFlatView();
      else this.setFreeFlight();
    }

    this.updatePageAddress();
  }

  /**
   * @returns Promise<BlueMapMap[]>
   */
  async loadMaps() {
    let settings = this.settings;
    let maps = [];

    // create maps
    if (settings.maps !== undefined) {
      let loadingPromises = settings.maps.map((mapId) => {
        let map = new BlueMapMap(
          mapId,
          settings.mapDataRoot + "/" + mapId,
          settings.liveDataRoot + "/" + mapId,
          this.loadBlocker,
          this.mapViewer.events,
        );
        maps.push(map);

        return map.loadSettings(this.mapViewer.revalidatedUrls).catch((error) => {
          alert(
            this.events,
            `Failed to load settings for map '${map.data.id}':` + error,
            "warning",
          );
        });
      });

      await Promise.all(loadingPromises);
    }

    // sort maps
    maps.sort((map1, map2) => {
      let sort = map1.data.sorting - map2.data.sorting;
      if (isNaN(sort)) return 0;
      return sort;
    });

    return maps;
  }

  async getSettings() {
    if (!this.settings) {
      let loaded = await this.loadSettings();
      this.settings = {
        version: "?",
        useCookies: false,
        defaultToFlatView: false,
        resolutionDefault: 1.0,
        minZoomDistance: 5,
        maxZoomDistance: 100000,
        hiresSliderMax: 500,
        hiresSliderDefault: 100,
        hiresSliderMin: 100,
        lowresSliderMax: 7000,
        lowresSliderDefault: 2000,
        lowresSliderMin: 500,
        mapDataRoot: "maps",
        liveDataRoot: "maps",
        maps: ["world", "world_the_end", "world_nether"],
        scripts: [],
        styles: [],
        ...loaded,
      };
    }

    return this.settings;
  }

  /**
   * @returns {Promise<Object>}
   */
  loadSettings() {
    return new Promise((resolve, reject) => {
      let loader = new RevalidatingFileLoader();
      loader.setRevalidatedUrls(new Set()); // force no-cache requests
      loader.setResponseType("json");
      loader.load(
        "settings.json",
        resolve,
        () => {},
        () => reject("Failed to load the settings.json!"),
      );
    });
  }

  /**
   * @param map {BlueMapMap}
   * @returns {Promise<Object>}
   */
  loadPlayerData(map) {
    return new Promise((resolve, reject) => {
      let loader = new RevalidatingFileLoader();
      loader.setRevalidatedUrls(new Set()); // force no-cache requests
      loader.setResponseType("json");
      loader.load(
        map.data.liveDataRoot + "/live/players.json",
        (fileData) => {
          if (!fileData) reject(`Failed to parse '${this.fileUrl}'!`);
          else resolve(fileData);
        },
        () => {},
        () => reject(`Failed to load '${this.fileUrl}'!`),
      );
    });
  }

  initPlayerMarkerManager() {
    if (this.playerMarkerManager) this.playerMarkerManager.dispose();

    const map = this.mapViewer.map;
    if (!map) return;

    const manager = new PlayerMarkerManager(
      this.mapViewer.markers,
      map.data.liveDataRoot + "/live/players.json",
      map.data.mapDataRoot + "/assets/playerheads/",
      this.events,
    );
    this.playerMarkerManager = manager;
    return manager
      .update()
      .then(() => {
        manager.setAutoUpdateInterval(1000);
      })
      .catch((e) => {
        alert(this.events, e, "warning");
        manager.dispose();
      });
  }

  initMarkerFileManager() {
    if (this.markerFileManager) this.markerFileManager.dispose();

    const map = this.mapViewer.map;
    if (!map) return;

    const manager = new NormalMarkerManager(
      this.mapViewer.markers,
      map.data.liveDataRoot + "/live/markers.json",
      this.events,
    );
    this.markerFileManager = manager;
    return manager
      .update()
      .then(() => {
        manager.setAutoUpdateInterval(1000 * 10);
      })
      .catch((e) => {
        alert(this.events, e, "warning");
        manager.dispose();
      });
  }

  updateControlsSettings() {
    let mouseInvert = this.appState.controls.invertMouse ? -1 : 1;

    this.freeFlightControls.mouseRotate.speedCapture =
      -1.5 * this.appState.controls.mouseSensitivity;
    this.freeFlightControls.mouseAngle.speedCapture =
      -1.5 * this.appState.controls.mouseSensitivity * mouseInvert;
    this.freeFlightControls.mouseRotate.speedRight = -2 * this.appState.controls.mouseSensitivity;
    this.freeFlightControls.mouseAngle.speedRight =
      -2 * this.appState.controls.mouseSensitivity * mouseInvert;
  }

  fullscreenChanged = () => {
    if (document.fullscreenElement) this.mainMenu.closeAll();
  };

  setPerspectiveView(transition = 0, minDistance = 5) {
    if (!this.mapViewer.map) return;
    if (!this.mapViewer.map.data.perspectiveView) return;
    if (this.viewAnimation) this.viewAnimation.cancel();

    let cm = this.mapViewer.controlsManager;
    cm.controls = null;

    let startDistance = cm.distance;
    let targetDistance = Math.max(5, minDistance, startDistance);

    let startY = cm.position.y;
    let targetY = MathUtils.lerp(
      this.mapViewer.map.terrainHeightAt(cm.position.x, cm.position.z) + 3,
      0,
      targetDistance / 500,
    );

    let startAngle = cm.angle;
    let targetAngle = Math.min(
      Math.PI / 2,
      startAngle,
      MapControls.getMaxPerspectiveAngleForDistance(targetDistance),
    );

    let startOrtho = cm.ortho;
    let startTilt = cm.tilt;

    // A zero-duration animation writes the address synchronously.
    this.appState.controls.state = "perspective";
    this.viewAnimation = animate(
      (p) => {
        let ep = EasingFunctions.easeInOutQuad(p);
        cm.position.y = MathUtils.lerp(startY, targetY, ep);
        cm.distance = MathUtils.lerp(startDistance, targetDistance, ep);
        cm.angle = MathUtils.lerp(startAngle, targetAngle, ep);
        cm.ortho = MathUtils.lerp(startOrtho, 0, p);
        cm.tilt = MathUtils.lerp(startTilt, 0, ep);
      },
      transition,
      (finished) => {
        this.mapControls.reset();
        if (finished) {
          cm.controls = this.mapControls;
          this.updatePageAddress();
        }
      },
    );
  }

  setFlatView(transition = 0, minDistance = 5) {
    if (!this.mapViewer.map) return;
    if (!this.mapViewer.map.data.flatView) return;
    if (this.viewAnimation) this.viewAnimation.cancel();

    let cm = this.mapViewer.controlsManager;
    cm.controls = null;

    let startDistance = cm.distance;
    let targetDistance = Math.max(5, minDistance, startDistance);

    let startRotation = cm.rotation;
    let startAngle = cm.angle;
    let startOrtho = cm.ortho;
    let startTilt = cm.tilt;

    this.appState.controls.state = "flat";
    this.viewAnimation = animate(
      (p) => {
        let ep = EasingFunctions.easeInOutQuad(p);
        cm.distance = MathUtils.lerp(startDistance, targetDistance, ep);
        cm.rotation = MathUtils.lerp(startRotation, 0, ep);
        cm.angle = MathUtils.lerp(startAngle, 0, ep);
        cm.ortho = MathUtils.lerp(startOrtho, 1, p);
        cm.tilt = MathUtils.lerp(startTilt, 0, ep);
      },
      transition,
      (finished) => {
        this.mapControls.reset();
        if (finished) {
          cm.controls = this.mapControls;
          this.updatePageAddress();
        }
      },
    );
  }

  setFreeFlight(transition = 0, targetY = undefined) {
    if (!this.mapViewer.map) return;
    if (!this.mapViewer.map.data.freeFlightView) return;
    if (this.viewAnimation) this.viewAnimation.cancel();

    let cm = this.mapViewer.controlsManager;
    cm.controls = null;

    let startDistance = cm.distance;

    let startY = cm.position.y;
    if (!targetY)
      targetY = this.mapViewer.map.terrainHeightAt(cm.position.x, cm.position.z) + 3 || startY;

    let startAngle = cm.angle;
    let targetAngle = Math.PI / 2;

    let startOrtho = cm.ortho;
    let startTilt = cm.tilt;

    this.appState.controls.state = "free";
    this.viewAnimation = animate(
      (p) => {
        let ep = EasingFunctions.easeInOutQuad(p);
        cm.position.y = MathUtils.lerp(startY, targetY, ep);
        cm.distance = MathUtils.lerp(startDistance, 0, ep);
        cm.angle = MathUtils.lerp(startAngle, targetAngle, ep);
        cm.ortho = MathUtils.lerp(startOrtho, 0, Math.min(p * 2, 1));
        cm.tilt = MathUtils.lerp(startTilt, 0, ep);
      },
      transition,
      (finished) => {
        if (finished) {
          cm.controls = this.freeFlightControls;
          this.updatePageAddress();
        }
      },
    );
  }

  setChunkBorders(chunkBorders) {
    this.mapViewer.data.uniforms.chunkBorders.value = chunkBorders;
  }

  setDebug(debug) {
    this.appState.debug = debug;

    if (debug) {
      this.mapViewer.stats.showPanel(0);
    } else {
      this.mapViewer.stats.showPanel(-1);
    }
  }

  setTheme(theme) {
    this.appState.theme = theme;

    if (theme === "light") {
      this.mapViewer.rootElement.classList.remove("theme-dark");
      this.mapViewer.rootElement.classList.remove("theme-contrast");
      this.mapViewer.rootElement.classList.add("theme-light");
    } else if (theme === "dark") {
      this.mapViewer.rootElement.classList.remove("theme-light");
      this.mapViewer.rootElement.classList.remove("theme-contrast");
      this.mapViewer.rootElement.classList.add("theme-dark");
    } else if (theme === "contrast") {
      this.mapViewer.rootElement.classList.remove("theme-light");
      this.mapViewer.rootElement.classList.remove("theme-dark");
      this.mapViewer.rootElement.classList.add("theme-contrast");
    } else {
      this.mapViewer.rootElement.classList.remove("theme-light");
      this.mapViewer.rootElement.classList.remove("theme-dark");
      this.mapViewer.rootElement.classList.remove("theme-contrast");
    }
  }

  setScreenshotClipboard(clipboard) {
    this.appState.screenshot.clipboard = clipboard;
  }

  async updateMap() {
    if (this.disposed || !this.mapViewer.map) return false;
    try {
      // Save any motion still waiting on the debounced address update. A
      // failed switch unloads the map, so a retry needs this camera address.
      this.updatePageAddress();
      this.mapViewer.clearTileCache();
      await this.switchMap(this.mapViewer.map.data.id, false);
      if (this.disposed || !this.mapViewer.map) return false;
      this.saveUserSettings();
      return true;
    } catch (e) {
      if (!this.disposed) alert(this.events, e, "error");
      return false;
    }
  }

  resetSettings() {
    this.saveUserSetting("resetSettings", true);
    location.reload();
  }

  async loadUserSettings() {
    if (!isNaN(this.settings.resolutionDefault))
      this.mapViewer.data.superSampling = this.settings.resolutionDefault;
    if (!isNaN(this.settings.hiresSliderDefault))
      this.mapViewer.data.loadedHiresViewDistance = this.settings.hiresSliderDefault;
    if (!isNaN(this.settings.lowresSliderDefault))
      this.mapViewer.data.loadedLowresViewDistance = this.settings.lowresSliderDefault;

    if (!this.settings.useCookies) return;

    if (this.loadUserSetting("resetSettings", false)) {
      alert(this.events, "Settings reset!", "info");
      this.saveUserSettings();
      return;
    }

    // If it's a reload, we assume the user is troubleshooting and actually
    // wants to fully refresh the map.
    const entry = performance.getEntriesByType?.("navigation")[0];
    if (entry?.type === "reload") {
      this.mapViewer.clearTileCache();
    }

    // Older overlay controls could persist zero resolution or negative distances.
    const loadNumber = (key, fallback, min, max) => {
      const value = this.loadUserSetting(key, fallback);
      return Number.isFinite(value) && value >= min && value <= max ? value : fallback;
    };
    const { hiresSliderMin, hiresSliderMax, lowresSliderMin, lowresSliderMax } = this.settings;
    this.mapViewer.superSampling = loadNumber(
      "superSampling",
      this.mapViewer.data.superSampling,
      0.5,
      2,
    );
    this.mapViewer.data.loadedHiresViewDistance = loadNumber(
      "hiresViewDistance",
      this.mapViewer.data.loadedHiresViewDistance,
      hiresSliderMin,
      hiresSliderMax,
    );
    this.mapViewer.data.loadedLowresViewDistance = loadNumber(
      "lowresViewDistance",
      this.mapViewer.data.loadedLowresViewDistance,
      lowresSliderMin,
      lowresSliderMax,
    );
    this.mapViewer.updateLoadedMapArea();
    this.appState.controls.mouseSensitivity = loadNumber(
      "mouseSensitivity",
      this.appState.controls.mouseSensitivity,
      0.1,
      5,
    );
    this.appState.controls.invertMouse = this.loadUserSetting(
      "invertMouse",
      this.appState.controls.invertMouse,
    );
    this.appState.controls.pauseTileLoading = this.loadUserSetting(
      "pauseTileLoading",
      this.appState.controls.pauseTileLoading,
    );
    this.appState.controls.showZoomButtons = this.loadUserSetting(
      "showZoomButtons",
      this.appState.controls.showZoomButtons,
    );
    this.updateControlsSettings();
    this.setTheme(this.loadUserSetting("theme", this.appState.theme));
    this.setScreenshotClipboard(
      this.loadUserSetting("screenshotClipboard", this.appState.screenshot.clipboard),
    );
    await setLanguage(this.loadUserSetting("lang", i18n.locale.value));
    if (this.disposed) return;
    this.setChunkBorders(
      this.loadUserSetting("chunkBorders", this.mapViewer.data.uniforms.chunkBorders.value),
    );
    this.setDebug(this.loadUserSetting("debug", this.appState.debug));

    alert(this.events, "Settings loaded!", "info");
  }

  saveUserSettings() {
    if (this.disposed || !this.settings.useCookies) return;

    this.saveUserSetting("resetSettings", false);

    this.saveUserSetting("superSampling", this.mapViewer.data.superSampling);
    this.saveUserSetting("hiresViewDistance", this.mapViewer.data.loadedHiresViewDistance);
    this.saveUserSetting("lowresViewDistance", this.mapViewer.data.loadedLowresViewDistance);
    this.saveUserSetting("mouseSensitivity", this.appState.controls.mouseSensitivity);
    this.saveUserSetting("invertMouse", this.appState.controls.invertMouse);
    this.saveUserSetting("pauseTileLoading", this.appState.controls.pauseTileLoading);
    this.saveUserSetting("showZoomButtons", this.appState.controls.showZoomButtons);
    this.saveUserSetting("theme", this.appState.theme);
    this.saveUserSetting("screenshotClipboard", this.appState.screenshot.clipboard);
    this.saveUserSetting("lang", i18n.locale.value);
    this.saveUserSetting("chunkBorders", this.mapViewer.data.uniforms.chunkBorders.value);
    this.saveUserSetting("debug", this.appState.debug);

    alert(this.events, "Settings saved!", "info");
  }

  loadUserSetting(key, defaultValue) {
    let value = getLocalStorage("bluemap-" + key);

    if (value === undefined) return defaultValue;
    return value;
  }

  saveUserSetting(key, value) {
    if (this.savedUserSettings.get(key) === value) return;
    if (setLocalStorage("bluemap-" + key, value)) {
      this.savedUserSettings.set(key, value);
    }
  }

  cameraMoved = () => {
    if (this.hashUpdateTimeout) clearTimeout(this.hashUpdateTimeout);
    this.hashUpdateTimeout = setTimeout(this.updatePageAddress, 1500);
    this.lastCameraMove = Date.now();
  };

  loadBlocker = async () => {
    if (!this.appState.controls.pauseTileLoading) return;

    let timeToWait;
    do {
      let timeSinceLastMove = Date.now() - this.lastCameraMove;
      timeToWait = 250 - timeSinceLastMove;
      if (timeToWait > 0) await this.sleep(timeToWait);
    } while (timeToWait > 0);
  };

  sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  getViewHash() {
    return getViewHash(this.mapViewer, this.appState.controls.state);
  }

  updatePageAddress = () => {
    if (this.disposed) return;
    const hash = this.getViewHash();
    if (hash) history.replaceState(history.state, "", hash);
  };

  loadPageAddress = () => {
    const hash = window.location.hash?.substring(1) || this.settings.startLocation || "";
    return loadMapLocation(this, hash);
  };

  mapInteraction = (event) => {
    if (event.detail.data.doubleTap) {
      let cm = this.mapViewer.controlsManager;
      if (!cm.controls) return;
      let pos = event.detail.hit?.point || event.detail.object?.getWorldPosition(new Vector3());
      if (!pos) return;

      let startDistance = cm.distance;
      let targetDistance = Math.max(startDistance * 0.25, 5);

      let startX = cm.position.x;
      let targetX = pos.x;

      let startZ = cm.position.z;
      let targetZ = pos.z;

      this.viewAnimation?.cancel();
      this.viewAnimation = animate((p) => {
        let ep = EasingFunctions.easeInOutQuad(p);
        cm.distance = MathUtils.lerp(startDistance, targetDistance, ep);
        cm.position.x = MathUtils.lerp(startX, targetX, ep);
        cm.position.z = MathUtils.lerp(startZ, targetZ, ep);
      }, 500);
    }
  };

  takeScreenshot = () => {
    let link = document.createElement("a");
    link.download = "bluemap-screenshot.png";
    link.href = this.mapViewer.renderer.domElement.toDataURL("image/png");
    link.click();

    if (this.appState.screenshot.clipboard) {
      this.mapViewer.renderer.domElement.toBlob((blob) => {
        // eslint-disable-next-line no-undef
        navigator.clipboard.write([new ClipboardItem({ ["image/png"]: blob })]).catch((e) => {
          alert(this.events, "Failed to copy screenshot to clipboard: " + e, "error");
        });
      });
    }
  };
}
