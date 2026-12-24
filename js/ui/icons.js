// === js/icons.js ===
/* ============================================================================
   PAINTERLY FORGED RASTER ICON SYSTEM (Stage 5 — v8.5-Final)
   13 Packed 3x3 WebP Atlases (117 Hand-Crafted Forged Icons, 60/60 Unique Skills)
   ============================================================================ */
window.FCL = window.FCL || {};

FCL.ICONS = {
  // Atlas lookup: key -> [atlasSuffix, col(0..2), row(0..2)]
  MAP: {
    // Skills 1 (Tank & Berserk)
    shield_slam:      ['sk1', 0, 0],
    fortress_wall:    ['sk1', 1, 0],
    quake_hammer:     ['sk1', 2, 0],
    iron_heart:       ['sk1', 0, 1],
    titan_dome:       ['sk1', 1, 1],
    blood_axe:        ['sk1', 2, 1],
    berserk_charge:   ['sk1', 0, 2],
    war_roar:         ['sk1', 1, 2],
    fury_flame:       ['sk1', 2, 2],

    // Skills 2 (Berserk, Mage, Valkyrie)
    volcano_cleave:   ['sk2', 0, 0],
    frost_shard:      ['sk2', 1, 0],
    lightning_chain:  ['sk2', 2, 0],
    blizzard_nova:    ['sk2', 0, 1],
    arcane_eye:       ['sk2', 1, 1],
    absolute_zero:    ['sk2', 2, 1],
    sky_spear:        ['sk2', 0, 2],
    dive_wings:       ['sk2', 1, 2],
    radiant_lance:    ['sk2', 2, 2],

    // Skills 3 (Valkyrie, Priestess, Alchemist)
    valkyrie_halo:    ['sk3', 0, 0],
    dawn_storm:       ['sk3', 1, 0],
    sun_ray:          ['sk3', 2, 0],
    sacred_mend:      ['sk3', 0, 1],
    phoenix_prayer:   ['sk3', 1, 1],
    anvil_grace:      ['sk3', 2, 1],
    solar_nova:       ['sk3', 0, 2],
    toxic_flask:      ['sk3', 1, 2],
    acid_bomb:        ['sk3', 2, 2],

    // Skills 4 (Alchemist, Goblin, Magma)
    elixir_burst:     ['sk4', 0, 0],
    mutagen_core:     ['sk4', 1, 0],
    plague_cloud:     ['sk4', 2, 0],
    fuse_bomb:        ['sk4', 0, 1],
    flame_barrel:     ['sk4', 1, 1],
    pyro_blast:       ['sk4', 2, 1],
    maniac_spark:     ['sk4', 0, 2],
    napalm_rain:      ['sk4', 1, 2],
    magma_fist:       ['sk4', 2, 2],

    // Skills 5 (Bosses & Combat Marks)
    meteor_rain:      ['sk5', 0, 0],
    void_orb:         ['sk5', 1, 0],
    void_rift:        ['sk5', 2, 0],
    void_cataclysm:   ['sk5', 0, 1],
    dragon_claw:      ['sk5', 1, 1],
    crit_burst:       ['sk5', 2, 1],
    orb_icon:         ['sk5', 0, 2],
    skull:            ['sk5', 1, 2],
    boss_crown:       ['sk5', 2, 2],

    // Skills 6 (Cryo-Colossus c1-c5, Lord Lava l2-l4, Void Lord vl3)
    cryo_boulder:     ['sk6', 0, 0],
    snow_storm:       ['sk6', 1, 0],
    cryo_barrier:     ['sk6', 2, 0],
    frost_hourglass:  ['sk6', 0, 1],
    cryo_zero_fist:   ['sk6', 1, 1],
    lava_eruption:    ['sk6', 2, 1],
    basalt_armor:     ['sk6', 0, 2],
    volcano_heart:    ['sk6', 1, 2],
    soul_siphon:      ['sk6', 2, 2],

    // Skills 7 (Void Lord vl4, Ash Dragon ad2-ad5, Prime Colossus pc1-pc4)
    rift_crown:       ['sk7', 0, 0],
    storm_wing:       ['sk7', 1, 0],
    searing_dash:     ['sk7', 2, 0],
    sky_scales:       ['sk7', 0, 1],
    ash_judgment:     ['sk7', 1, 1],
    prime_hammer:     ['sk7', 2, 1],
    bastion_epochs:   ['sk7', 0, 2],
    molten_wave:      ['sk7', 1, 2],
    anvil_heart:      ['sk7', 2, 2],

    // Skills 8 (Prime Colossus pc5 + Forged Battle & Audio UI)
    prime_judgment:   ['sk8', 0, 0],
    quench_blade:     ['sk8', 1, 0],
    weak_core:        ['sk8', 2, 0],
    bgm_on:           ['sk8', 0, 1],
    bgm_off:          ['sk8', 1, 1],
    heat_crucible:    ['sk8', 2, 1],
    intent_atk:       ['sk8', 0, 2],
    intent_ult:       ['sk8', 1, 2],
    intent_debuff:    ['sk8', 2, 2],

    // Relics 1-9
    phoenix_ember:    ['rel1', 0, 0],
    titan_shield:     ['rel1', 1, 0],
    shield:           ['rel1', 1, 0],
    spark_pendulum:   ['rel1', 2, 0],
    berserk_fang:     ['rel1', 0, 1],
    winter_shard:     ['rel1', 1, 1],
    colossus_seal:    ['rel1', 2, 1],
    storm_heart:      ['rel1', 0, 2],
    bastion_mirror:   ['rel1', 1, 2],
    dragon_heart:     ['rel1', 2, 2],

    // Relics 10-15 & Forge
    ether_eye:        ['rel2', 0, 0],
    undying_anvil:    ['rel2', 1, 0],
    chrono_gear:      ['rel2', 2, 0],
    plague_prism:     ['rel2', 0, 1],
    prime_brand:      ['rel2', 1, 1],
    eternal_crucible: ['rel2', 2, 1],
    anvil:            ['rel2', 0, 2],
    relic:            ['rel2', 1, 2],
    duo_flame:        ['rel2', 2, 2],

    // Currencies & Materials 1
    gold:             ['res1', 0, 0],
    sparks:           ['res1', 1, 0],
    seals:            ['res1', 2, 0],
    dna:              ['res1', 0, 1],
    xp:               ['res1', 1, 1],
    lock:             ['res1', 2, 1],
    star:             ['res1', 0, 2],
    ingot:            ['res1', 1, 2],
    ember:            ['res1', 2, 2],

    // Materials 2 & 5 Classes
    frost:            ['res2', 0, 0],
    rune:             ['res2', 1, 0],
    core:             ['res2', 2, 0],
    essence:          ['res2', 0, 1],
    cls_might:        ['res2', 1, 1],
    cls_tech:         ['res2', 2, 1],
    cls_spirit:       ['res2', 0, 2],
    cls_agility:      ['res2', 1, 2],
    cls_steel:        ['res2', 2, 2],

    // Bottom Nav, Sound & Diamond Stars
    nav_base:         ['nav', 0, 0],
    nav_roster:       ['nav', 1, 0],
    nav_fight:        ['nav', 2, 0],
    nav_shop:         ['nav', 0, 1],
    nav_quests:       ['nav', 1, 1],
    sfx_on:           ['nav', 2, 1],
    sfx_off:          ['nav', 0, 2],
    diamond_star_on:  ['nav', 1, 2],
    diamond_star_off: ['nav', 2, 2],

    // v9.3.0 Custom Forged Artifact/Card Icons & Order Emblems (art1 & art2)
    art_hammer:       ['art1', 0, 0],
    art_ember_heart:  ['art1', 1, 0],
    art_cryo_anvil:   ['art1', 2, 0],
    art_eclipse_eye:  ['art1', 0, 1],
    art_titan_horn:   ['art1', 1, 1],
    art_compass:      ['art1', 2, 1],
    art_void_crystal: ['art1', 0, 2],
    art_aegis_shield: ['art1', 1, 2],
    art_soul_chalice: ['art1', 2, 2],

    art_hourglass:    ['art2', 0, 0],
    art_ether_blade:  ['art2', 1, 0],
    art_order_charm:  ['art2', 2, 0],
    ord_anvil:        ['art2', 0, 1],
    ord_ember:        ['art2', 1, 1],
    ord_eclipse:      ['art2', 2, 1]
  },

  // Render a crisp raster sprite tile from one of the 10 packed 3x3 WebP atlases
  tile(key, cls, isSkill) {
    var entry = this.MAP[String(key || 'star')] || this.MAP.star;
    var bx = entry[1] * 50;
    var by = entry[2] * 50;
    var extra = (isSkill ? 'fcl-sk-atl ' : '') + (cls || '');
    return '<span class="fcl-svg fcl-atl fcl-atl-' + entry[0] + ' ' + extra + '" style="background-position:' + bx + '% ' + by + '%" aria-hidden="true"></span>';
  },

  // General UI / Currency / Class / Material / Relic icons
  get(key, cls) {
    var k = String(key || '');
    var c = 'fcl-svg ' + (cls || 'ico-xs');
    if (k === 'stats_ico') {
      return '<svg class="' + c + '" viewBox="0 0 24 24" fill="none" aria-hidden="true">' +
        '<rect x="3" y="13" width="4" height="8" rx="1" fill="#4ce8ff" stroke="#140a06" stroke-width="1"/>' +
        '<rect x="10" y="8" width="4" height="13" rx="1" fill="#ffd84a" stroke="#140a06" stroke-width="1"/>' +
        '<rect x="17" y="4" width="4" height="17" rx="1" fill="#ff7b24" stroke="#140a06" stroke-width="1"/>' +
      '</svg>';
    }
    if (k === 'gift') {
      return '<svg class="' + c + '" viewBox="0 0 24 24" fill="none" aria-hidden="true">' +
        '<rect x="3.5" y="10" width="17" height="10.5" rx="2" fill="#d97b18" stroke="#140a06" stroke-width="1.4"/>' +
        '<rect x="2.5" y="6.8" width="19" height="4" rx="1.2" fill="#ffd84a" stroke="#140a06" stroke-width="1.3"/>' +
        '<rect x="10.4" y="6.8" width="3.2" height="13.7" fill="#ff3b4a" stroke="#140a06" stroke-width="1"/>' +
        '<path d="M12 6.8C9.2 6.8 7 5.2 7.6 3.7C8.2 2.3 10.6 3.4 12 6.8ZM12 6.8C14.8 6.8 17 5.2 16.4 3.7C15.8 2.3 13.4 3.4 12 6.8Z" fill="#ff5464" stroke="#140a06" stroke-width="1.2"/>' +
      '</svg>';
    }
    if (k === 'book') {
      return '<svg class="' + c + '" viewBox="0 0 24 24" fill="none" aria-hidden="true">' +
        '<path d="M3 5.5C6 4.4 9.5 4.6 12 6.2C14.5 4.6 18 4.4 21 5.5V18.8C18 17.7 14.5 18 12 19.5C9.5 18 6 17.7 3 18.8V5.5Z" fill="#f2d59b" stroke="#140a06" stroke-width="1.5" stroke-linejoin="round"/>' +
        '<path d="M12 6.2V19.5" stroke="#8a4b14" stroke-width="1.6"/>' +
        '<path d="M6 9H9.5M6 12H9.5M14.5 9H18M14.5 12H18" stroke="#8a4b14" stroke-width="1.4" stroke-linecap="round"/>' +
      '</svg>';
    }
    if (k === 'eye_ico') {
      return '<svg class="' + c + '" viewBox="0 0 24 24" fill="none" aria-hidden="true">' +
        '<path d="M2.5 12C4.8 7.5 8.2 5.5 12 5.5C15.8 5.5 19.2 7.5 21.5 12C19.2 16.5 15.8 18.5 12 18.5C8.2 18.5 4.8 16.5 2.5 12Z" fill="#2a1c16" stroke="#ffd84a" stroke-width="1.7"/>' +
        '<circle cx="12" cy="12" r="3.4" fill="#4ce8ff" stroke="#140a06" stroke-width="1.2"/>' +
        '<circle cx="13" cy="11" r="1.1" fill="#ffffff"/>' +
      '</svg>';
    }
    if (k === 'swords') {
      return '<svg class="' + c + '" viewBox="0 0 24 24" fill="none" aria-hidden="true">' +
        '<path d="M4.5 19.5L9.5 14.5M19.5 4.5L11 13L13 15L19.5 4.5Z" stroke="#ffe478" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>' +
        '<path d="M19.5 19.5L14.5 14.5M4.5 4.5L13 13L11 15L4.5 4.5Z" stroke="#68e8ff" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>' +
        '<path d="M7.5 12.5L11.5 16.5M16.5 12.5L12.5 16.5" stroke="#ff942e" stroke-width="2" stroke-linecap="round"/>' +
      '</svg>';
    }
    if (k === 'save_ico') {
      return '<svg class="' + c + '" viewBox="0 0 24 24" fill="none" aria-hidden="true">' +
        '<path d="M4.5 4.5H16.5L19.5 7.5V19.5H4.5V4.5Z" fill="#d99626" stroke="#140a06" stroke-width="1.5" stroke-linejoin="round"/>' +
        '<rect x="7.5" y="4.5" width="7.5" height="5.2" fill="#fff2cc" stroke="#140a06" stroke-width="1.1"/>' +
        '<rect x="7" y="13" width="10" height="6.5" rx="1" fill="#2a1910" stroke="#140a06" stroke-width="1.1"/>' +
      '</svg>';
    }
    if (k === 'star_essence') {
      return '<svg class="' + c + '" viewBox="0 0 24 24" fill="none" aria-hidden="true">' +
        '<defs><linearGradient id="fclSeG" x1="3" y1="2" x2="21" y2="22" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#fff4a8"/><stop offset="48%" stop-color="#e278ff"/><stop offset="100%" stop-color="#5ae8ff"/></linearGradient></defs>' +
        '<path d="M12 1.8L14.9 8.6L22 12L14.9 15.4L12 22.2L9.1 15.4L2 12L9.1 8.6L12 1.8Z" fill="url(#fclSeG)" stroke="#140806" stroke-width="1.5" stroke-linejoin="round"/>' +
        '<path d="M12 6.2L13.7 10.3L17.8 12L13.7 13.7L12 17.8L10.3 13.7L6.2 12L10.3 10.3L12 6.2Z" fill="#fffbe6"/>' +
      '</svg>';
    }
    if (k === 'bolt_ico') {
      return '<svg class="' + c + '" viewBox="0 0 24 24" fill="none" aria-hidden="true">' +
        '<path d="M13.5 2.5L5 13.5H11.5L10.2 21.5L19 10.5H12.5L13.5 2.5Z" fill="#4ce8ff" stroke="#140a06" stroke-width="1.5" stroke-linejoin="round"/>' +
      '</svg>';
    }
    if (k === 'crown') {
      return '<svg class="' + c + '" viewBox="0 0 24 24" fill="none" aria-hidden="true">' +
        '<path d="M3 18L5 8L9.5 12L12 6L14.5 12L19 8L21 18H3Z" fill="#ffd84a" stroke="#140a06" stroke-width="1.4" stroke-linejoin="round"/>' +
        '<rect x="4" y="18" width="16" height="2.6" rx="1" fill="#ff9e2c" stroke="#140a06" stroke-width="1"/>' +
      '</svg>';
    }
        if (k === 'bgm_on') {
      return '<svg class="' + c + '" viewBox="0 0 24 24" fill="none" aria-hidden="true">' +
        '<path d="M9 17.5V6.2L19 4.5V15.5" stroke="#ffe478" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>' +
        '<circle cx="6.8" cy="17.8" r="2.7" fill="#ffe478" stroke="#140a06" stroke-width="1"/>' +
        '<circle cx="16.8" cy="15.8" r="2.7" fill="#ffe478" stroke="#140a06" stroke-width="1"/>' +
      '</svg>';
    }
    if (k === 'bgm_off') {
      return '<svg class="' + c + '" viewBox="0 0 24 24" fill="none" aria-hidden="true">' +
        '<path d="M9 17.5V6.2L19 4.5V15.5" stroke="#b8a898" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" opacity="0.65"/>' +
        '<circle cx="6.8" cy="17.8" r="2.5" fill="#b8a898" opacity="0.65"/>' +
        '<circle cx="16.8" cy="15.8" r="2.5" fill="#b8a898" opacity="0.65"/>' +
        '<line x1="4" y1="4" x2="20" y2="20" stroke="#ff4d5e" stroke-width="2.6" stroke-linecap="round"/>' +
      '</svg>';
    }
    if (k === 'sfx_on') {
      return '<svg class="' + c + '" viewBox="0 0 24 24" fill="none" aria-hidden="true">' +
        '<path d="M4.5 9.5H8.5L13.5 5.2V18.8L8.5 14.5H4.5V9.5Z" fill="#ffe478" stroke="#140a06" stroke-width="1"/>' +
        '<path d="M16.2 8.6C17.6 9.9 17.6 14.1 16.2 15.4" stroke="#ffe478" stroke-width="2.1" stroke-linecap="round"/>' +
        '<path d="M18.8 6.2C21.2 8.8 21.2 15.2 18.8 17.8" stroke="#ffd24a" stroke-width="2" stroke-linecap="round"/>' +
      '</svg>';
    }
    if (k === 'sfx_off') {
      return '<svg class="' + c + '" viewBox="0 0 24 24" fill="none" aria-hidden="true">' +
        '<path d="M4.5 9.5H8.5L13.5 5.2V18.8L8.5 14.5H4.5V9.5Z" fill="#b8a898" opacity="0.65"/>' +
        '<line x1="4" y1="4" x2="20" y2="20" stroke="#ff4d5e" stroke-width="2.6" stroke-linecap="round"/>' +
      '</svg>';
    }

    return this.tile(key, cls || '', false);
  },

  // Full-Bleed Painterly Forged Skill Tile (Hero Detail & Battle Dock)
  skillTile(sk) {
    if (!sk) return this.tile('star', 'sk-svg', true);
    var id = sk.id || '';
    var vfx = sk.vfx || '';
    var idMap = {
      b1: 'shield_slam', b2: 'fortress_wall', b3: 'quake_hammer', b4: 'iron_heart', b5: 'titan_dome',
      r1: 'blood_axe', r2: 'berserk_charge', r3: 'war_roar', r4: 'fury_flame', r5: 'volcano_cleave',
      i1: 'frost_shard', i2: 'lightning_chain', i3: 'blizzard_nova', i4: 'arcane_eye', i5: 'absolute_zero',
      v1: 'sky_spear', v2: 'dive_wings', v3: 'radiant_lance', v4: 'valkyrie_halo', v5: 'dawn_storm',
      s1: 'sun_ray', s2: 'sacred_mend', s3: 'phoenix_prayer', s4: 'anvil_grace', s5: 'solar_nova',
      a1: 'toxic_flask', a2: 'acid_bomb', a3: 'elixir_burst', a4: 'mutagen_core', a5: 'plague_cloud',
      g1: 'fuse_bomb', g2: 'flame_barrel', g3: 'pyro_blast', g4: 'maniac_spark', g5: 'napalm_rain',
      l1: 'magma_fist', l2: 'lava_eruption', l3: 'basalt_armor', l4: 'volcano_heart', l5: 'meteor_rain',
      c1: 'cryo_boulder', c2: 'snow_storm', c3: 'cryo_barrier', c4: 'frost_hourglass', c5: 'cryo_zero_fist',
      vl1: 'void_orb', vl2: 'void_rift', vl3: 'soul_siphon', vl4: 'rift_crown', vl5: 'void_cataclysm',
      ad1: 'dragon_claw', ad2: 'storm_wing', ad3: 'searing_dash', ad4: 'sky_scales', ad5: 'ash_judgment',
      pc1: 'prime_hammer', pc2: 'bastion_epochs', pc3: 'molten_wave', pc4: 'anvil_heart', pc5: 'prime_judgment',
      vu1: 'volcano_cleave', vu2: 'magma_fist', vu3: 'lava_eruption', vu4: 'volcano_heart', vu5: 'meteor_rain',
      ve1: 'lightning_chain', ve2: 'fuse_bomb', ve3: 'chrono_gear', ve4: 'arcane_eye', ve5: 'dawn_storm',
      se1: 'void_orb', se2: 'sacred_mend', se3: 'void_rift', se4: 'valkyrie_halo', se5: 'void_cataclysm',
      fr1: 'frost_shard', fr2: 'radiant_lance', fr3: 'blizzard_nova', fr4: 'frost_hourglass', fr5: 'absolute_zero',
      aa1: 'art_compass', aa2: 'bastion_epochs', aa3: 'void_rift', aa4: 'rift_crown', aa5: 'void_cataclysm',
      ch1: 'chrono_gear', ch2: 'frost_hourglass', ch3: 'void_rift', ch4: 'rift_crown', ch5: 'void_cataclysm',
      mo1: 'blood_axe', mo2: 'soul_siphon', mo3: 'void_orb', mo4: 'ash_judgment', mo5: 'void_cataclysm',
      he1: 'prime_hammer', he2: 'basalt_armor', he3: 'molten_wave', he4: 'anvil_heart', he5: 'prime_judgment'
    };
    var kind = idMap[id];
    if (!kind) {
      if (sk.passive) kind = 'iron_heart';
      else if (sk.revive || sk.healPct || sk.healLowestPct) kind = 'sacred_mend';
      else if (sk.shieldPct || sk.teamShieldPct) kind = 'fortress_wall';
      else if (vfx === 'meteor') kind = 'meteor_rain';
      else if (vfx === 'frostbolt' || vfx === 'blizzard') kind = 'frost_shard';
      else if (vfx === 'lightning' || vfx === 'storm') kind = 'lightning_chain';
      else if (vfx === 'voidorb' || vfx === 'voidwave') kind = 'void_orb';
      else kind = 'blood_axe';
    }
    return this.tile(kind, 'sk-svg', true);
  },

  // Legacy comic frame overlay removed in Stage 3 (zero dead SVG nodes)
  inkFrameOverlay() {
    return '';
  },

  // Forged obsidian & bronze hexagonal emblem socket
  hexSlot(innerHtml, rimCol, bgCol, sizeCls) {
    var rc = rimCol || '#c9923e';
    var bc = bgCol || '#1a110c';
    return '<div class="fcl-hex-wrap ' + (sizeCls || '') + '">' +
      '<svg class="fcl-hex-bg" viewBox="0 0 64 56" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
        '<polygon points="16,2 48,2 62,28 48,54 16,54 2,28" fill="#0a0605" stroke="#0a0605" stroke-width="2"/>' +
        '<polygon points="17.5,4.5 46.5,4.5 59.5,28 46.5,51.5 17.5,51.5 4.5,28" fill="' + bc + '" stroke="' + rc + '" stroke-width="3.2"/>' +
        '<polygon points="19,7.5 45,7.5 56,28 45,48.5 19,48.5 8,28" fill="none" stroke="rgba(255,226,164,0.28)" stroke-width="1.2"/>' +
      '</svg>' +
      '<div class="fcl-hex-in">' + innerHtml + '</div>' +
    '</div>';
  },

  // Forged 4-pointed diamond star (Episodes & Chapters — Painterly Raster!)
  diamondStar(on) {
    return this.tile(on ? 'diamond_star_on' : 'diamond_star_off', 'ep-dia-svg', false);
  },

  // Forged golden-obsidian shard badge for unlocked chapter headers (replaces acid-pink comic DNA!)
  dnaCorner() {
    return '<span class="cc-dna-badge" aria-hidden="true">' + this.tile('dna', 'cc-dna-ico', false) + '</span>';
  },

  // Forged dark-iron padlock medallion for locked chapters (replaces comic white starburst!)
  lockCrack() {
    return '<span class="cc-lock-medallion" aria-hidden="true">' + this.tile('lock', 'cc-lock-ico', false) + '</span>';
  },

  // Dynamic forge vignette backdrop URI (100% quote-safe)
  posterBgUri(hexA, hexB, hexRay) {
    var svg =
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 220" preserveAspectRatio="none">' +
      '<defs>' +
        '<radialGradient id="rg" cx="50%" cy="44%" r="70%">' +
          '<stop offset="0%" stop-color="' + hexA + '" stop-opacity="0.52"/>' +
          '<stop offset="56%" stop-color="' + hexB + '" stop-opacity="0.92"/>' +
          '<stop offset="100%" stop-color="#0b0706" stop-opacity="1"/>' +
        '</radialGradient>' +
        '<linearGradient id="sh" x1="0" y1="0" x2="1" y2="1">' +
          '<stop offset="0%" stop-color="' + hexRay + '" stop-opacity="0.16"/>' +
          '<stop offset="48%" stop-color="#000000" stop-opacity="0"/>' +
          '<stop offset="100%" stop-color="#080504" stop-opacity="0.65"/>' +
        '</linearGradient>' +
      '</defs>' +
      '<rect width="180" height="220" fill="#0d0807"/>' +
      '<rect width="180" height="220" fill="url(#rg)"/>' +
      '<rect width="180" height="220" fill="url(#sh)"/>' +
      '<polygon points="90,0 135,0 78,220 42,220" fill="' + hexRay + '" opacity="0.07"/>' +
      '</svg>';
    return 'url("data:image/svg+xml;utf8,' + encodeURIComponent(svg) + '")';
  },

  // Forged clockwork gear emblem for Settings / Save button in bottom nav
  mascot() {
    return this.tile('chrono_gear', 'fcl-mascot-svg', false);
  }
};
