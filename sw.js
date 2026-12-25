// === Service Worker: Forge of Colossi Legends v18.5.15-apk ===
const CACHE_NAME = 'fcl-v18.5.15-apk';
const CORE_SHELL = [
  "./",
  "./index.html",
  "./manifest.json",
  "./css/fonts.css",
  "./css/core.css",
  "./css/atlases.css",
  "./css/polish.css",
  "./assets/fonts/FCSerif.woff2",
  "./assets/fonts/FCNarrow.woff2",
  "./js/core/meta.js",
  "./js/data/assets-manifest.js",
  "./js/data/heroes-enemies.js",
  "./js/data/combat-data.js",
  "./js/data/modes-data.js",
  "./js/data/story-lore.js",
  "./js/ui/icons.js",
  "./js/core/audio.js",
  "./js/core/mobile.js",
  "./assets/icons/icon-192.png",
  "./assets/icons/icon-512.png",
  "./assets/ui/css_frame_mythic.webp",
  "./assets/ui/boss_bar_frame.webp",
  "./assets/ui/combat_event_banner.webp",
  "./assets/ui/hero_medallion_frame.webp",
  "./assets/ui/skill_slot_frame.webp",
  "./assets/ui/duo_ult_banner.webp",
  "./assets/ui/parry_crest.webp",
  "./assets/ui/citadel_plaque.webp",
  "./assets/ui/trophy_rack_frame.webp",
  "./assets/ui/forged_btn_gold.webp",
  "./assets/ui/crucible_slot_frame.webp",
  "./assets/ui/chest_scroll_ribbon.webp",
  "./assets/ui/forged_back_btn.webp",
  "./assets/ui/hall_plaque_frame.webp",
  "./assets/ui/dialogue_box_frame.webp",
  "./assets/ui/nav_bar_beam.webp",
  "./assets/ui/battle_shield_btn.webp",
  "./assets/ui/res_slot_frame.webp",
  "./assets/ui/squad_slot_frame.webp",
  "./assets/ui/boot_bar_frame.webp",
  "./assets/ui/hero_card_gold.webp",
  "./assets/ui/hero_card_bronze.webp",
  "./assets/ui/boss_rage_overlay.webp",
  "./assets/ui/ult_cutin_frame.webp",
  "./assets/ui/battle_vs_crest.webp",
  "./assets/ui/hero_pedestal.webp",
  "./assets/ui/map_node_stage.webp",
  "./assets/ui/map_node_boss.webp",
  "./assets/ui/victory_crest.webp",
  "./assets/ui/battle_dock_beam.webp",
  "./assets/ui/defeat_crest.webp",
  "./assets/ui/boss_rage_emblem.webp",
  "./assets/audio/sfx/anvil.wav",
  "./assets/audio/sfx/parry.wav",
  "./assets/audio/sfx/crush.wav",
  "./assets/audio/sfx/break_shatter.wav",
  "./assets/audio/sfx/horn.wav",
  "./assets/audio/sfx/chest_reveal.wav",
  "./js/core/state.js",
  "./js/core/loader.js",
  "./js/battle/engine.js",
  "./js/battle/mechanics.js",
  "./js/battle/combat.js",
  "./js/battle/cinema.js",
  "./js/battle/vfx.js",
  "./js/battle/renderer.js",
  "./js/ui/core.js",
  "./js/ui/modes.js",
  "./js/ui/heroes.js",
  "./js/ui/modals.js",
  "./js/ui/story-qa.js",
  "./js/ui/intro.js",
  "./js/main.js",
  "./assets/sprites/heroes/tank.webp",
  "./assets/sprites/heroes/tank_atk.webp",
  "./assets/sprites/heroes/berserk.webp",
  "./assets/sprites/heroes/berserk_atk.webp",
  "./assets/sprites/heroes/mage.webp",
  "./assets/sprites/heroes/mage_atk.webp",
  "./assets/sprites/heroes/valkyrie.webp",
  "./assets/sprites/heroes/valkyrie_atk.webp",
  "./assets/sprites/heroes/priestess.webp",
  "./assets/sprites/heroes/priestess_atk.webp",
  "./assets/sprites/heroes/alchemist.webp",
  "./assets/sprites/heroes/alchemist_atk.webp",
  "./assets/sprites/vfx/vfx_atlas_4x4.webp",
  "./assets/sprites/vfx/hammer.webp",
  "./assets/sprites/vfx/shield.webp",
  "./assets/sprites/vfx/spear.webp",
  "./assets/sprites/vfx/bomb.webp",
  "./assets/sprites/arenas/bg_lava.webp",
  "./assets/sprites/enemies/enemy_goblin.webp",
  "./assets/sprites/enemies/enemy_goblin_atk.webp",
  "./assets/sprites/enemies/minion_imp.webp",
  "./assets/sprites/enemies/minion_imp_atk.webp",
  "./assets/sprites/ui/ui_poster_story.webp",
  "./assets/sprites/ui/ui_poster_daily.webp",
  "./assets/sprites/ui/ui_poster_tower.webp",
  "./assets/sprites/ui/ui_poster_arena.webp",
  "./assets/sprites/ui/ui_poster_raid.webp",
  "./assets/sprites/ui/ui_banner_victory.webp",
  "./assets/sprites/ui/ui_banner_defeat.webp",
  "./assets/sprites/ui/ui_map_ch1.webp",
  "./assets/sprites/story/story_anvil.webp",
  "./assets/sprites/story/story_colossus.webp",
  "./assets/sprites/story/story_mentor.webp",
  "./assets/sprites/arenas/citadel_ruin.webp",
  "./assets/ui/css_bg_hall.webp",
  "./assets/ui/css_bg_main_stage.webp",
  "./assets/ui/css_bg_relic_workshop.webp",
  "./assets/ui/css_bg_roster.webp",
  "./assets/ui/css_bg_shop.webp",
  "./assets/ui/css_boot_splash.webp",
  "./assets/ui/css_btn_cyan.webp",
  "./assets/ui/css_btn_gold.webp",
  "./assets/ui/css_btn_lime.webp",
  "./assets/ui/css_btn_purple.webp",
  "./assets/ui/css_btn_red.webp",
  "./assets/ui/css_frame_bronze.webp",
  "./assets/ui/css_frame_gold.webp",
  "./assets/ui/css_frame_silver.webp",
  "./assets/ui/css_panel_obsidian.webp",
  "./assets/ui/forged_btn_dark.webp",
  "./assets/ui/forged_close_btn.webp",
  "./assets/ui/forged_modal_panel.webp",
  "./assets/ui/portrait_frame_hollow.webp",
  "./assets/ui/atlases/fcl_atl_art1.webp",
  "./assets/ui/atlases/fcl_atl_art2.webp",
  "./assets/ui/atlases/fcl_atl_nav.webp",
  "./assets/ui/atlases/fcl_atl_rel1.webp",
  "./assets/ui/atlases/fcl_atl_rel2.webp",
  "./assets/ui/atlases/fcl_atl_res1.webp",
  "./assets/ui/atlases/fcl_atl_res2.webp",
  "./assets/ui/atlases/fcl_atl_sk1.webp",
  "./assets/ui/atlases/fcl_atl_sk2.webp",
  "./assets/ui/atlases/fcl_atl_sk3.webp",
  "./assets/ui/atlases/fcl_atl_sk4.webp",
  "./assets/ui/atlases/fcl_atl_sk5.webp",
  "./assets/ui/atlases/fcl_atl_sk6.webp",
  "./assets/ui/atlases/fcl_atl_sk7.webp",
  "./assets/ui/atlases/fcl_atl_sk8.webp",
  "./assets/audio/sfx/astral_pulse.mp3",
  "./assets/audio/sfx/boss_enrage.mp3",
  "./assets/audio/sfx/duo_ult.mp3",
  "./assets/audio/sfx/orb_pickup.mp3",
  "./assets/audio/sfx/reaction_boom.mp3",
  "./assets/audio/sfx/vs_clash.mp3",
  "./assets/icons/apple-touch-icon.png",
  "./assets/icons/icon-maskable-512.png"
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(CORE_SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Cache-first for static media/fonts/sprites/audio; network-first for HTML/CSS/JS
  const isStaticAsset = url.pathname.includes('/assets/');
  if (isStaticAsset) {
    event.respondWith(
      caches.match(req).then((cached) => {
        if (cached) return cached;
        return fetch(req).then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(req, copy));
          }
          return res;
        });
      })
    );
  } else {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(req, copy));
          }
          return res;
        })
        .catch(() => caches.match(req))
    );
  }
});
