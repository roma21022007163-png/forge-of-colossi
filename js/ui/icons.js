// === js/icons.js ===
/* ============================================================================
   PAINTERLY FORGED RASTER ICON SYSTEM (Stage 5 — v8.5-Final)
   13 Packed 3x3 WebP Atlases (117 Hand-Crafted Forged Icons, 60/60 Unique Skills)
   ============================================================================ */
window.FCL = window.FCL || {};

FCL.ICONS = {
  // Atlas lookup: key -> [atlasSuffix, col(0..2), row(0..2)]
  MAP: {
    // v18.6.0: Extra 4x4 Forged UI Atlas (replaces ALL remaining inline SVGs!)
    stats_ico:        ['uiextra', 0, 0, 4],
    gift:             ['uiextra', 1, 0, 4],
    book:             ['uiextra', 2, 0, 4],
    eye_ico:          ['uiextra', 3, 0, 4],
    swords:           ['uiextra', 0, 1, 4],
    save_ico:         ['uiextra', 1, 1, 4],
    star_essence:     ['uiextra', 2, 1, 4],
    bolt_ico:         ['uiextra', 3, 1, 4],
    crown:            ['uiextra', 0, 2, 4],
    bgm_on:           ['uiextra', 1, 2, 4],
    bgm_off:          ['uiextra', 2, 2, 4],
    sfx_on:           ['uiextra', 3, 2, 4],
    sfx_off:          ['uiextra', 0, 3, 4],
    armor_break_ico:  ['uiextra', 1, 3, 4],
    hex_socket_ico:   ['uiextra', 2, 3, 4],
    burst_ico:        ['uiextra', 3, 3, 4],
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
    var is4 = entry[3] === 4;
    var step = is4 ? (100 / 3) : 50;
    var bx = +(entry[1] * step).toFixed(4);
    var by = +(entry[2] * step).toFixed(4);
    var extra = (is4 ? 'fcl-atl-4x4 ' : '') + (isSkill ? 'fcl-sk-atl ' : '') + (cls || '');
    return '<span class="fcl-svg fcl-atl fcl-atl-' + entry[0] + ' ' + extra + '" style="background-position:' + bx + '% ' + by + '%" aria-hidden="true"></span>';
  },

  // General UI / Currency / Class / Material / Relic icons
  get(key, cls) {
    return this.tile(String(key || 'star'), cls || 'ico-xs', false);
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
      he1: 'prime_hammer', he2: 'basalt_armor', he3: 'molten_wave', he4: 'anvil_heart', he5: 'prime_judgment',
      ap1: 'lightning_chain', ap2: 'anvil_heart', ap3: 'blizzard_nova', ap4: 'valkyrie_halo', ap5: 'prime_judgment'
    };
    var kind = idMap[id];
    if (!kind) {
      if (sk.passive) kind = 'iron_heart';
      else if (sk.revive || sk.healPct || sk.healLowestPct) kind = 'sacred_mend';
      else if (sk.shieldPct || sk.teamShieldPct) kind = 'fortress_wall';
      else if (vfx === 'meteor') kind = 'meteor_rain';
      else if (vfx === 'frostbolt' || vfx === 'blizzard') kind = 'frost_shard';
      else if (vfx === 'lightning' || vfx === 'storm') kind = 'lightning_chain';
      else if (vfx === 'voidorb' || vfx === 'voidwave' || vfx === 'orbital_rift') kind = 'void_orb';
      else if (vfx === 'ice_pillars') kind = 'frost_shard';
      else if (vfx === 'chain_pull') kind = 'magma_fist';
      else if (vfx === 'blade_rain') kind = 'void_rift';
      else if (vfx === 'backstab_blink') kind = 'soul_siphon';
      else if (vfx === 'elemental_vortex') kind = 'prime_judgment';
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
    var src = (FCL.CONFIG && FCL.CONFIG.ASSETS && FCL.CONFIG.ASSETS.hex_socket_forged) || 'assets/ui/hex_socket_forged.webp';
    return '<div class="fcl-hex-wrap ' + (sizeCls || '') + '">' +
      '<img class="fcl-hex-art" src="' + src + '" alt="" draggable="false" aria-hidden="true">' +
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

  // v19.5.0: Pure GPU CSS forge vignette gradient (0 inline <svg> in entire codebase!)
  posterBgUri(hexA, hexB, hexRay) {
    var cA = hexA || '#ffd84a';
    var cB = hexB || '#1a0f0b';
    var cR = hexRay || '#ffd84a';
    return 'radial-gradient(circle at 50% 42%, ' + cA + '66 0%, ' + cB + 'eb 58%, #0b0706 100%), linear-gradient(135deg, ' + cR + '24 0%, rgba(0,0,0,0) 48%, rgba(8,5,4,0.72) 100%)';
  },

  // Forged clockwork gear emblem for Settings / Save button in bottom nav
  mascot() {
    return this.tile('chrono_gear', 'fcl-mascot-svg', false);
  }
};
