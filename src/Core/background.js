const SKINS = [
  "alice", "bob", "techno", "thebiggelo", "corrupted", "diana", "strange", "endoskeleton",
  "ganyu", "georgenotfound", "holly", "hutao", "jake", "james", "klee", "kyoko",
  "adele", "chris", "deadpool", "galactus", "heather", "ironman", "suit", "levi", "lexi",
  "natalie", "remus", "sara", "transformer", "vindicate", "adventure", "aether", "apex",
  "ariel", "aurora", "celeste", "cody", "ember", "finn", "glory", "hunter", "katie",
  "nova", "panda", "raven", "seraphina", "vain", "zane", "tester", "qhyun", "banana",
  "sushi", "ethan", "duck", "cat", "remlin"
      ];

      const CAPES = [
  "angry-pig", "bao", "cloud", "cow", "creeper", "golden-apple", "grass-block", "heart",
  "pumpkin", "maki", "mushroom", "soul-creeper", "sushi", "salmon", "amethyst", "cheeser",
  "crimson-voyager", "duck", "frie", "galaxy", "migration", "shaded-green", "skulk",
  "withered", "yellow", "yin-yang", "wooden-sword", "stone-sword", "iron-sword",
  "gold-sword", "diamond-sword", "emerald-sword"
      ];

      const GAME_DOMAINS = ["miniblox.io", "miniblox.online"];

      let accountsCache = null;

      const ASSET_TYPES = {
  skin: {
    names: SKINS,
    basePath: "/textures/entity/skins/",
    ruleOffset: 1000,
    storageKey: "currentSkins"
  },
  cape: {
    names: CAPES,
    basePath: "/textures/entity/capes/",
    ruleOffset: 2000,
    storageKey: "currentCapes"
  }
  };

  function getAssetConfig(type) {
  const config = ASSET_TYPES[type];
  if (!config) throw new Error(`Unknown asset type: ${type}`);
  return config;
  }

  function getRuleId(type, name) {
  const config = getAssetConfig(type);
  const index = config.names.indexOf(name);
  if (index === -1) throw new Error(`Unknown ${type}: ${name}`);
  return config.ruleOffset + index;
  }

  async function setAsset(type, name, customUrl) {
  const config = getAssetConfig(type);
  const originalPath = `${config.basePath}${name}.png`;
  const isHttpUrl = typeof customUrl === 'string' && /^https?:\/\//i.test(customUrl);
  const redirectUrl = isHttpUrl ? customUrl : null;
  const ruleId = getRuleId(type, name);

  if (redirectUrl) {
    await chrome.declarativeNetRequest.updateDynamicRules({
      removeRuleIds: [ruleId],
      addRules: [{
        id: ruleId,
        priority: 1,
        action: { type: "redirect", redirect: { url: redirectUrl } },
        condition: {
          requestDomains: GAME_DOMAINS,
          urlFilter: `${originalPath}*`,
          resourceTypes: ["image", "other"]
        }
      }]
    });
  } else {
    await chrome.declarativeNetRequest.updateDynamicRules({
      removeRuleIds: [ruleId]
    });
  }

  const stored = await chrome.storage.local.get([config.storageKey]);
  const activeAssets = stored[config.storageKey] || {};
  if (customUrl) activeAssets[name] = customUrl;
  else delete activeAssets[name];
  await chrome.storage.local.set({ [config.storageKey]: activeAssets });
  }

  async function resetAsset(type, name) {
  const config = getAssetConfig(type);
  const ruleId = getRuleId(type, name);

  await chrome.declarativeNetRequest.updateDynamicRules({
    removeRuleIds: [ruleId]
  });

  const stored = await chrome.storage.local.get([config.storageKey]);
  const activeAssets = stored[config.storageKey] || {};
  delete activeAssets[name];
  await chrome.storage.local.set({ [config.storageKey]: activeAssets });
  }

  async function resetAllAssets(type) {
  const config = getAssetConfig(type);
  const stored = await chrome.storage.local.get([config.storageKey]);
  const activeAssets = stored[config.storageKey] || {};
  const ruleIds = Object.keys(activeAssets)
    .map(name => {
      try {
        return getRuleId(type, name);
      } catch {
        return null;
      }
    })
    .filter(Number.isInteger);

  if (ruleIds.length > 0) {
    await chrome.declarativeNetRequest.updateDynamicRules({
      removeRuleIds: ruleIds
    });
  }

  await chrome.storage.local.set({ [config.storageKey]: {} });
  }

  function getActiveAssets(type, sendResponse) {
  const config = getAssetConfig(type);
  chrome.storage.local.get([config.storageKey]).then(data => {
    sendResponse({ success: true, assets: data[config.storageKey] || {} });
  });
  }

  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {

  if (message?.type === 'mfAccounts:get') {
    const url = chrome.runtime.getURL('assets/accounts.json');
    if (accountsCache && accountsCache.url === url) {
      sendResponse({ success: true, json: accountsCache.json });
      return false;
    }
    fetch(url, { cache: 'no-store' })
      .then(r => r.ok ? r.json() : null)
      .then(json => {
        accountsCache = { url, json };
        sendResponse({ success: true, json });
      })
      .catch(() => sendResponse({ success: false, json: null }));
    return true;
  }

  const handlers = {
    setSkin: () => setAsset("skin", message.skinName, message.customUrl),
    resetSkin: () => resetAsset("skin", message.skinName),
    resetAllSkins: () => resetAllAssets("skin"),
    setCape: () => setAsset("cape", message.capeName, message.customUrl),
    resetCape: () => resetAsset("cape", message.capeName),
    resetAllCapes: () => resetAllAssets("cape")
  };

  if (handlers[message.type]) {
    handlers[message.type]()
      .then(() => sendResponse({ success: true }))
      .catch(error => sendResponse({ success: false, error: error.message }));
    return true;
  }

  if (message.type === "getSkins") {
    getActiveAssets("skin", response => {
      sendResponse({ success: true, skins: response.assets });
    });
    return true;
  }

  if (message.type === "getCapes") {
    getActiveAssets("cape", response => {
      sendResponse({ success: true, capes: response.assets });
    });
    return true;
  }

  if (message.type === "getSkinList") {
    sendResponse({ success: true, skins: SKINS });
  }

  if (message.type === "getCapeList") {
    sendResponse({ success: true, capes: CAPES });
  }
  });

  const SPRITESHEET_URL = "https://raw.githubusercontent.com/shusukegxe/MiniFeather-Client/refs/heads/main/pvtexpack.png";
  const SPRITESHEET_FALLBACK_URL = chrome.runtime.getURL("assets/pvtexpack.png");
  const SPRITESHEET_RULE_ID = 999;

  async function getActiveSpritesheetUrl() {
  const { mfCustomSpritesheetUrl } = await chrome.storage.local.get(["mfCustomSpritesheetUrl"]);
  // dnr no traga redirects a data: — esos los sirve el interceptor in-page
  // (TextureInterceptor) leyendo localStorage. si le paso un dataurl la regla
  // se invalida y con suerte solo cae esa... o el batch entero. ni jugar.
  if (mfCustomSpritesheetUrl && !String(mfCustomSpritesheetUrl).startsWith("data:")) return mfCustomSpritesheetUrl;
  try {
    const res = await fetch(SPRITESHEET_FALLBACK_URL, { method: "HEAD" });
    if (res.ok) return SPRITESHEET_FALLBACK_URL;
  } catch (_) {}
  return SPRITESHEET_URL;
  }

  const TEXTURE_PACK_REDIRECT_BASE = "https://miniblox.io/auth-api/texturepacks/user/0870278c-abeb-4e7c-825c-a0bfa845704f/minecraft-texture-pack/";

  const EXTRA_TEXTURES = [
  { id: 10000, from: "/textures/armor/leather_layer_1.png", to: "armor/leather_layer_1.png" },
  { id: 10001, from: "/textures/armor/leather_layer_2.png", to: "armor/leather_layer_2.png" },
  { id: 10002, from: "/textures/armor/gold_layer_1.png", to: "armor/gold_layer_1.png" },
  { id: 10003, from: "/textures/armor/gold_layer_2.png", to: "armor/gold_layer_2.png" },
  { id: 10004, from: "/textures/armor/chainmail_layer_1.png", to: "armor/chainmail_layer_1.png" },
  { id: 10005, from: "/textures/armor/chainmail_layer_2.png", to: "armor/chainmail_layer_2.png" },
  { id: 10006, from: "/textures/armor/iron_layer_1.png", to: "armor/iron_layer_1.png" },
  { id: 10007, from: "/textures/armor/iron_layer_2.png", to: "armor/iron_layer_2.png" },
  { id: 10008, from: "/textures/armor/diamond_layer_1.png", to: "armor/diamond_layer_1.png" },
  { id: 10009, from: "/textures/armor/diamond_layer_2.png", to: "armor/diamond_layer_2.png" },
  { id: 10010, from: "/textures/entity/sheep/sheep.png", to: "entity/sheep/sheep.png" },
  { id: 10011, from: "/textures/entity/spider/spider.png", to: "entity/spider/spider.png" },
  { id: 10012, from: "/textures/entity/zombie/zombie.png", to: "entity/zombie/zombie.png" },
  { id: 10013, from: "/textures/entity/skeleton/skeleton.png", to: "entity/skeleton/skeleton.png" },
  { id: 10014, from: "/textures/entity/creeper/creeper.png", to: "entity/creeper/creeper.png" },
  { id: 10015, from: "/textures/entity/slime/slime.png", to: "entity/slime/slime.png" },
  { id: 10016, from: "/textures/entity/wolf/wolf.png", to: "entity/wolf/wolf.png" },
  { id: 10017, from: "/textures/entity/villager/villager.png", to: "entity/villager/villager.png" },
  { id: 10018, from: "/textures/entity/iron_golem/iron_golem.png", to: "entity/iron_golem/iron_golem.png" },
  { id: 10019, from: "/textures/entity/chest/normal_double.png", to: "entity/chest/normal_double.png" }
  ];

  const LOCAL_TEXTURES = [
  "entity/armorstand/wood.png",
  "entity/arrow.png",
  "entity/bed/black.png",
  "entity/bed/blue.png",
  "entity/bed/brown.png",
  "entity/bed/cyan.png",
  "entity/bed/gray.png",
  "entity/bed/green.png",
  "entity/bed/light_blue.png",
  "entity/bed/light_gray.png",
  "entity/bed/lime.png",
  "entity/bed/magenta.png",
  "entity/bed/orange.png",
  "entity/bed/pink.png",
  "entity/bed/purple.png",
  "entity/bed/red.png",
  "entity/bed/white.png",
  "entity/bed/yellow.png",
  "entity/boat/acacia.png",
  "entity/boat/birch.png",
  "entity/boat/dark_oak.png",
  "entity/boat/jungle.png",
  "entity/boat/oak.png",
  "entity/boat/spruce.png",
  "entity/cat/all_black.png",
  "entity/cat/black.png",
  "entity/cat/british_shorthair.png",
  "entity/cat/calico.png",
  "entity/cat/cat_collar.png",
  "entity/cat/jellie.png",
  "entity/cat/ocelot.png",
  "entity/cat/persian.png",
  "entity/cat/ragdoll.png",
  "entity/cat/red.png",
  "entity/cat/siamese.png",
  "entity/cat/tabby.png",
  "entity/cat/white.png",
  "entity/chicken/chicken.png",
  "entity/cow/cow.png",
  "entity/creeper/creeper.png",
  "entity/enchanting_table_book.png",
  "entity/experience_orb.png",
  "entity/ghost/ghost.png",
  "entity/minecart/minecart.png",
  "entity/pig/pig.png",
  "entity/sheep/sheep.png",
  "entity/sheep/sheep_fur.png",
  "entity/skeleton/sans.png",
  "entity/skeleton/skeleton.png",
  "entity/slime/slime.png",
  "entity/snowman/snowman.png",
  "entity/spider/spider.png",
  "entity/villager/butcher.png",
  "entity/villager/farmer.png",
  "entity/villager/librarian.png",
  "entity/villager/priest.png",
  "entity/villager/smith.png",
  "entity/wolf/wolf.png",
  "entity/wolf/wolf_angry.png",
  "entity/wolf/wolf_collar.png",
  "entity/wolf/wolf_tame.png",
  "entity/zombie/zombie.png",
  "entity/zombie_cowman/zombie_cowman.png",
  "mace.png",
  "misc/enchanted_item_glint.png",
  "models/armor/chainmail_layer_1.png",
  "models/armor/chainmail_layer_2.png",
  "models/armor/diamond_layer_1.png",
  "models/armor/diamond_layer_2.png",
  "models/armor/emerald_layer_1.png",
  "models/armor/emerald_layer_2.png",
  "models/armor/gold_layer_1.png",
  "models/armor/gold_layer_2.png",
  "models/armor/infernium_layer_1.png",
  "models/armor/infernium_layer_2.png",
  "models/armor/iron_layer_1.png",
  "models/armor/iron_layer_2.png",
  "models/armor/leather_layer_1.png",
  "models/armor/leather_layer_1_overlay.png",
  "models/armor/leather_layer_2.png",
  "models/armor/leather_layer_2_overlay.png",
  "particle/Sprite-0002.png",
  "particle/acacia_leaf_1.png",
  "particle/acacia_leaf_2.png",
  "particle/angry.png",
  "particle/azalea_leaf_1.png",
  "particle/azalea_leaf_2.png",
  "particle/azalea_leaf_3.png",
  "particle/azalea_leaf_4.png",
  "particle/azalea_leaf_5.png",
  "particle/azalea_leaf_6.png",
  "particle/bamboo_leaf_1.png",
  "particle/bamboo_leaf_2.png",
  "particle/bamboo_leaf_3.png",
  "particle/bamboo_leaf_4.png",
  "particle/barrier.png",
  "particle/birch_leaf_1.png",
  "particle/birch_leaf_2.png",
  "particle/birch_leaf_3.png",
  "particle/birch_leaf_4.png",
  "particle/birch_leaf_5.png",
  "particle/birch_leaf_6.png",
  "particle/brimwood_leaf_1.png",
  "particle/brimwood_leaf_2.png",
  "particle/brimwood_leaf_3.png",
  "particle/brimwood_leaf_4.png",
  "particle/brimwood_leaf_5.png",
  "particle/brimwood_leaf_6.png",
  "particle/bubble.png",
  "particle/cascade_0.png",
  "particle/cascade_1.png",
  "particle/cascade_10.png",
  "particle/cascade_11.png",
  "particle/cascade_2.png",
  "particle/cascade_3.png",
  "particle/cascade_4.png",
  "particle/cascade_5.png",
  "particle/cascade_6.png",
  "particle/cascade_7.png",
  "particle/cascade_8.png",
  "particle/cascade_9.png",
  "particle/critical_hit.png",
  "particle/drip_fall.png",
  "particle/drip_hang.png",
  "particle/drip_land.png",
  "particle/effect_0.png",
  "particle/effect_1.png",
  "particle/effect_2.png",
  "particle/effect_3.png",
  "particle/effect_4.png",
  "particle/ender_bubble.png",
  "particle/ender_bubble_pop_0.png",
  "particle/ender_bubble_pop_1.png",
  "particle/ender_bubble_pop_2.png",
  "particle/ender_bubble_pop_3.png",
  "particle/ender_bubble_pop_4.png",
  "particle/eucalyptus_leaf_1.png",
  "particle/eucalyptus_leaf_2.png",
  "particle/eucalyptus_leaf_3.png",
  "particle/eucalyptus_leaf_4.png",
  "particle/eucalyptus_leaf_5.png",
  "particle/eucalyptus_leaf_6.png",
  "particle/explosion_0.png",
  "particle/explosion_1.png",
  "particle/explosion_10.png",
  "particle/explosion_11.png",
  "particle/explosion_12.png",
  "particle/explosion_13.png",
  "particle/explosion_14.png",
  "particle/explosion_15.png",
  "particle/explosion_2.png",
  "particle/explosion_3.png",
  "particle/explosion_4.png",
  "particle/explosion_5.png",
  "particle/explosion_6.png",
  "particle/explosion_7.png",
  "particle/explosion_8.png",
  "particle/explosion_9.png",
  "particle/firefly.png",
  "particle/flame.png",
  "particle/generic_0.png",
  "particle/generic_1.png",
  "particle/generic_2.png",
  "particle/generic_3.png",
  "particle/generic_4.png",
  "particle/generic_5.png",
  "particle/generic_6.png",
  "particle/generic_7.png",
  "particle/glint.png",
  "particle/golden_larch_leaf_1.png",
  "particle/golden_larch_leaf_2.png",
  "particle/golden_larch_leaf_3.png",
  "particle/heart.png",
  "particle/jungle_leaf_1.png",
  "particle/jungle_leaf_2.png",
  "particle/jungle_leaf_3.png",
  "particle/kapok_leaf_1.png",
  "particle/kapok_leaf_2.png",
  "particle/kapok_leaf_3.png",
  "particle/kapok_leaf_4.png",
  "particle/larch_leaf_1.png",
  "particle/larch_leaf_2.png",
  "particle/larch_leaf_3.png",
  "particle/lava.png",
  "particle/magnolia_leaf_1.png",
  "particle/magnolia_leaf_2.png",
  "particle/magnolia_leaf_3.png",
  "particle/magnolia_leaf_4.png",
  "particle/magnolia_leaf_5.png",
  "particle/magnolia_leaf_6.png",
  "particle/mangrove_leaf_1.png",
  "particle/mangrove_leaf_2.png",
  "particle/mangrove_leaf_3.png",
  "particle/mangrove_leaf_4.png",
  "particle/mangrove_leaf_5.png",
  "particle/mangrove_leaf_6.png",
  "particle/maple_leaf_1.png",
  "particle/maple_leaf_2.png",
  "particle/maple_leaf_3.png",
  "particle/note.png",
  "particle/oak_leaf_1.png",
  "particle/oak_leaf_2.png",
  "particle/oak_leaf_3.png",
  "particle/oak_leaf_4.png",
  "particle/oak_leaf_5.png",
  "particle/oak_leaf_6.png",
  "particle/redwood_leaf_1.png",
  "particle/redwood_leaf_2.png",
  "particle/ru_baobab_leaf_1.png",
  "particle/ru_baobab_leaf_2.png",
  "particle/ru_baobab_leaf_3.png",
  "particle/ru_baobab_leaf_4.png",
  "particle/ru_cypress_leaf_1.png",
  "particle/ru_cypress_leaf_2.png",
  "particle/ru_palm_leaf_1.png",
  "particle/ru_palm_leaf_2.png",
  "particle/sga_a.png",
  "particle/sga_b.png",
  "particle/sga_c.png",
  "particle/sga_d.png",
  "particle/sga_e.png",
  "particle/sga_f.png",
  "particle/sga_g.png",
  "particle/sga_h.png",
  "particle/sga_i.png",
  "particle/sga_j.png",
  "particle/sga_k.png",
  "particle/sga_l.png",
  "particle/sga_m.png",
  "particle/sga_n.png",
  "particle/sga_o.png",
  "particle/sga_p.png",
  "particle/sga_q.png",
  "particle/sga_r.png",
  "particle/sga_s.png",
  "particle/sga_t.png",
  "particle/sga_u.png",
  "particle/sga_v.png",
  "particle/sga_w.png",
  "particle/sga_x.png",
  "particle/sga_y.png",
  "particle/sga_z.png",
  "particle/socotra_leaf_1.png",
  "particle/socotra_leaf_2.png",
  "particle/socotra_leaf_3.png",
  "particle/socotra_leaf_4.png",
  "particle/socotra_leaf_5.png",
  "particle/socotra_leaf_6.png",
  "particle/socotra_leaf_7.png",
  "particle/socotra_leaf_8.png",
  "particle/soul_fire_flame.png",
  "particle/spell_0.png",
  "particle/spell_1.png",
  "particle/spell_2.png",
  "particle/spell_3.png",
  "particle/spell_4.png",
  "particle/spell_5.png",
  "particle/spell_6.png",
  "particle/spell_7.png",
  "particle/splash_0.png",
  "particle/splash_1.png",
  "particle/splash_2.png",
  "particle/splash_3.png",
  "particle/spruce_leaf_1.png",
  "particle/spruce_leaf_2.png",
  "particle/water_ripple_1.png",
  "particle/water_ripple_2.png",
  "particle/water_ripple_3.png",
  "particle/water_ripple_4.png",
  "particle/water_ripple_5.png",
  "particle/water_ripple_6.png",
  "particle/water_ripple_7.png",
  "particle/water_splash_1.png",
  "particle/water_splash_2.png",
  "particle/water_splash_3.png",
  "particle/water_splash_4.png",
  "particle/water_splash_5.png",
  "particle/water_splash_6.png",
  "particle/water_splash_7.png",
  "particle/water_splash_8.png",
  "particle/water_splash_9.png",
  "particle/water_splash_foam_1.png",
  "particle/water_splash_foam_2.png",
  "particle/water_splash_foam_3.png",
  "particle/water_splash_foam_4.png",
  "particle/water_splash_foam_5.png",
  "particle/water_splash_foam_6.png",
  "particle/water_splash_foam_7.png",
  "particle/water_splash_foam_8.png",
  "particle/water_splash_foam_9.png",
  "particle/water_splash_ring_1.png",
  "particle/water_splash_ring_2.png",
  "particle/water_splash_ring_3.png",
  "particle/water_splash_ring_4.png",
  "particle/water_splash_ring_5.png",
  "particle/water_splash_ring_6.png",
  "particle/water_splash_ring_7.png",
  "particle/water_splash_ring_8.png",
  "particle/water_splash_ring_9.png",
  "particle/white_oak_leaf_1.png",
  "particle/white_oak_leaf_2.png",
  "particle/white_oak_leaf_3.png",
  "particle/white_oak_leaf_4.png",
  "particle/white_oak_leaf_5.png",
  "particle/white_oak_leaf_6.png",
  "particle/white_spruce_leaf_1.png",
  "particle/white_spruce_leaf_2.png",
  "particle/willow_leaf_1.png",
  "particle/willow_leaf_2.png",
  "particle/willow_leaf_3.png",
  "particle/willow_leaf_4.png",
  "particle/willow_leaf_5.png",
  "particle/willow_leaf_6.png",
  "particle/willow_leaf_7.png",
  "particle/willow_leaf_8.png",
  "particle/ww_baobab_leaf_1.png",
  "particle/ww_baobab_leaf_10.png",
  "particle/ww_baobab_leaf_2.png",
  "particle/ww_baobab_leaf_3.png",
  "particle/ww_baobab_leaf_4.png",
  "particle/ww_baobab_leaf_5.png",
  "particle/ww_baobab_leaf_6.png",
  "particle/ww_baobab_leaf_7.png",
  "particle/ww_baobab_leaf_8.png",
  "particle/ww_baobab_leaf_9.png",
  "particle/ww_cypress_leaf_1.png",
  "particle/ww_cypress_leaf_2.png",
  "particle/ww_cypress_leaf_3.png",
  "particle/ww_cypress_leaf_4.png",
  "particle/ww_cypress_leaf_5.png",
  "particle/ww_cypress_leaf_6.png",
  "particle/ww_palm_leaf_1.png",
  "particle/ww_palm_leaf_2.png",
  "particle/ww_palm_leaf_3.png",
  "particle/ww_palm_leaf_4.png",
  "spear/diamond_spear.png",
  "spear/golden_spear.png",
  "spear/infernium_spear.png",
  "spear/iron_spear.png",
  "spear/stone_spear.png",
  "spear/wooden_spear.png",
  "spear/copper_spear_in_hand.png",
  "spear/diamond_spear_in_hand.png",
  "spear/golden_spear_in_hand.png",
  "spear/infernium_spear_in_hand.png",
  "spear/iron_spear_in_hand.png",
  "spear/stone_spear_in_hand.png",
  "spear/wooden_spear_in_hand.png"
      ];

      const MENU_UI_IMAGES = [

          ];

          const LOCAL_TEXTURES_BASE_ID = 20000;
          const LOCAL_TEXTURES_MAX_ID = 29999;
          const LOCAL_TEXTURES_RULE_IDS = Array.from(
  { length: LOCAL_TEXTURES_MAX_ID - LOCAL_TEXTURES_BASE_ID + 1 },
  (_, i) => LOCAL_TEXTURES_BASE_ID + i
      );
      const MENU_UI_RULE_ID = 30000;

      function buildLocalTextureRules(enabled) {
  if (!enabled) return [];
  return LOCAL_TEXTURES.map((rel, i) => ({
    id: LOCAL_TEXTURES_BASE_ID + i,
    priority: 2,
    action: { type: "redirect", redirect: { url: chrome.runtime.getURL("textures/" + rel) } },
    condition: {
      requestDomains: GAME_DOMAINS,
      urlFilter: `/textures/${rel}*`,
      resourceTypes: ["image", "other"]
    }
  }));
  }

  async function applyLocalTextures() {
  const { localTexturesEnabled } = await chrome.storage.local.get(["localTexturesEnabled"]);
  await chrome.declarativeNetRequest.updateDynamicRules({
    removeRuleIds: LOCAL_TEXTURES_RULE_IDS,
    addRules: buildLocalTextureRules(localTexturesEnabled !== false)
  });
  }

  async function applyMenuUi() {
  const { menuUiOverrideEnabled } = await chrome.storage.local.get(["menuUiOverrideEnabled"]);
  const rules = (menuUiOverrideEnabled !== false && MENU_UI_IMAGES.length)
    ? MENU_UI_IMAGES.map((name, i) => {
        const stem = name.replace(/\.(webp|png|jpg)$/i, "");
        return {
          id: MENU_UI_RULE_ID + i,
          priority: 1,
          action: { type: "redirect", redirect: { url: chrome.runtime.getURL("assets/menu/" + name) } },
          condition: {
            requestDomains: GAME_DOMAINS,
            urlFilter: `/assets/${stem}-*`,
            resourceTypes: ["image", "other"]
          }
        };
      })
    : [];
  await chrome.declarativeNetRequest.updateDynamicRules({
    removeRuleIds: MENU_UI_IMAGES.map((_, i) => MENU_UI_RULE_ID + i),
    addRules: rules
  });
  }

  async function applySpritesheet() {
  const { spritesheetEnabled } = await chrome.storage.local.get(["spritesheetEnabled"]);
  const spritesheetUrl = await getActiveSpritesheetUrl();

  const spritesheetRules = (spritesheetEnabled !== false && spritesheetUrl)
    ? [{
        id: SPRITESHEET_RULE_ID,
        priority: 1,
        action: { type: "redirect", redirect: { url: spritesheetUrl } },
        condition: {
          requestDomains: GAME_DOMAINS,
          urlFilter: "/textures/spritesheet*",
          resourceTypes: ["image", "other"]
        }
      }]
    : [];

  // dos llamadas separadas: si una regla sale invalidada (url muerta, etc.)
  // que caiga SOLO ese grupo y no arrastre los redirects de mobs/armor con ella.
  try {
    await chrome.declarativeNetRequest.updateDynamicRules({
      removeRuleIds: [SPRITESHEET_RULE_ID],
      addRules: spritesheetRules
    });
  } catch (error) {
    console.warn("minifeather bg spritesheet rule rejected:", error?.message || error);
  }

  try {
    await chrome.declarativeNetRequest.updateDynamicRules({
      removeRuleIds: EXTRA_TEXTURES.map(texture => texture.id),
      addRules: EXTRA_TEXTURES.map(texture => ({
        id: texture.id,
        priority: 1,
        action: { type: "redirect", redirect: { url: TEXTURE_PACK_REDIRECT_BASE + texture.to } },
        condition: {
          requestDomains: GAME_DOMAINS,
          urlFilter: `${texture.from}*`,
          resourceTypes: ["image", "other"]
        }
      }))
    });
  } catch (error) {
    console.warn("minifeather bg extra texture rules rejected:", error?.message || error);
  }
  }

  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {

  if (message.type === "MF_KLIPY_FETCH" || message.type === "MF_BRIDGE_FETCH") {
    const KLIPY_API_RE = /^https:\/\/api\.klipy\.com\/api\/v1\/[\w-]+\/gifs\/(search|trending)(\?.*)?$/;
    const url = String(message.url || "");
    console.log('minifeather bg MF_BRIDGE_FETCH url:', url);
    if (message.type === "MF_BRIDGE_FETCH" && !KLIPY_API_RE.test(url)) {
      console.warn('minifeather bg URL rejected by KLIPY_API_RE:', url);
      sendResponse({ data: "" });
      return true;
    }
    fetch(url)
      .then(r => {
        console.log('minifeather bg fetch status:', r.status, "ok:", r.ok);
        if (!r.ok) throw new Error("HTTP " + r.status);
        return r.text();
      })
      .then(text => {
        console.log('minifeather bg fetch OK, length:', text.length);
        sendResponse({ data: text });
      })
      .catch(error => {
        console.warn('minifeather bg fetch failed:', String(error?.message || error));
        sendResponse({ data: "", error: String(error?.message || error) });
      });
    return true;
  }

  if (message.type === "MF_UPLOAD_IMAGE") {
    // paste/drag chat images: upload to catbox (no account, permanent urls, no
    // github). endpoint is exact-match so the proxy stays locked down. :D
    (async () => {
      try {
        const b64 = String(message.b64 || "");
        if (!b64 || b64.length > 16 * 1024 * 1024) throw new Error("imagen demasiado grande (max 10mb)");
        const bytes = Uint8Array.from(atob(b64), ch => ch.charCodeAt(0));
        const form = new FormData();
        form.append("reqtype", "fileupload");
        form.append("fileToUpload", new File([bytes], String(message.name || "image.png"), { type: String(message.mime || "image/png") }));
        const res = await fetch("https://catbox.moe/user/api.php", { method: "POST", body: form });
        const url = (await res.text()).trim();
        if (!res.ok || !/^https:\/\/files\.catbox\.moe\/[\w.]+$/.test(url)) throw new Error("catbox " + res.status);
        sendResponse({ success: true, url });
      } catch (error) {
        sendResponse({ success: false, error: String(error?.message || error) });
      }
    })();
    return true;
  }

  if (message.type === "mfSetPageZoom") {
    const zoom = Math.min(5, Math.max(0.25, Number(message.zoom) || 1));
    const tabId = sender?.tab?.id;
    if (tabId != null) {
      chrome.tabs.getZoom(tabId)
        .then(current => {
          if (Math.abs(current - zoom) < 0.001) {
            sendResponse({ success: true, skipped: true });
            return;
          }
          return chrome.tabs.setZoom(tabId, zoom)
            .then(() => sendResponse({ success: true }));
        })
        .catch(error => sendResponse({ success: false, error: String(error?.message || error) }));
    } else {
      sendResponse({ success: false, error: "NO_TAB" });
    }
    return true;
  }

  if (message.type === "setSpritesheet") {
    chrome.storage.local.set({ spritesheetEnabled: message.enabled })
      .then(applySpritesheet)
      .then(() => sendResponse({ success: true }))
      .catch(error => sendResponse({ success: false, error: error.message }));
    return true;
  }

  if (message.type === "getSpritesheet") {
    chrome.storage.local.get(["spritesheetEnabled"]).then(data => {
      sendResponse({ success: true, enabled: data.spritesheetEnabled !== false });
    });
    return true;
  }

  if (message.type === "setCustomSpritesheet") {
    const url = message.url || null;
    chrome.storage.local.set({ mfCustomSpritesheetUrl: url })
      .then(applySpritesheet)
      .then(() => sendResponse({ success: true }))
      .catch(error => sendResponse({ success: false, error: error.message }));
    return true;
  }

  if (message.type === "getCustomSpritesheet") {
    chrome.storage.local.get(["mfCustomSpritesheetUrl"]).then(data => {
      sendResponse({ success: true, url: data.mfCustomSpritesheetUrl || null });
    });
    return true;
  }

  if (message.type === "setLocalTextures") {
    chrome.storage.local.set({ localTexturesEnabled: message.enabled })
      .then(applyLocalTextures)
      .then(() => sendResponse({ success: true }))
      .catch(error => sendResponse({ success: false, error: error.message }));
    return true;
  }

  if (message.type === "getLocalTextures") {
    chrome.storage.local.get(["localTexturesEnabled"]).then(data => {
      sendResponse({ success: true, enabled: data.localTexturesEnabled !== false });
    });
    return true;
  }

  if (message.type === "setMenuUiOverride") {
    chrome.storage.local.set({ menuUiOverrideEnabled: message.enabled })
      .then(applyMenuUi)
      .then(() => sendResponse({ success: true }))
      .catch(error => sendResponse({ success: false, error: error.message }));
    return true;
  }

  if (message.type === "getMenuUiOverride") {
    chrome.storage.local.get(["menuUiOverrideEnabled"]).then(data => {
      sendResponse({ success: true, enabled: data.menuUiOverrideEnabled !== false });
    });
    return true;
  }
  });

  chrome.runtime.onInstalled.addListener(async () => {
  const existing = await chrome.storage.local.get(["settings", "spritesheetEnabled"]);
  await chrome.storage.local.set({
    settings: {
      ...(existing.settings || {}),
      rebrand: existing.settings?.rebrand ?? true,
      supportAds: existing.settings?.supportAds ?? false,
      discord: existing.settings?.discord ?? true,
      keystrokes: existing.settings?.keystrokes ?? true
    },
    spritesheetEnabled: existing.spritesheetEnabled !== false
  });
  await applySpritesheet();
  await applyLocalTextures();
  await applyMenuUi();
  });

  applySpritesheet();
  applyLocalTextures();
  applyMenuUi();

  (function () {
  'use strict';

  const OWNER = 'DevOfficial-Client';
  const REPO = 'MiniFeather-Client';
  const BRANCH = 'main';
  const REPOSITORY_URL = `https://github.com/${OWNER}/${REPO}`;
  const API_BASE = `https://api.github.com/repos/${OWNER}/${REPO}`;
  const RAW_MANIFEST = `https://raw.githubusercontent.com/${OWNER}/${REPO}/${BRANCH}/manifest.json`;
  const DOWNLOAD_URL = `${REPOSITORY_URL}/archive/refs/heads/${BRANCH}.zip`;
  const ALARM_NAME = 'mfUpdaterCheck';
  const CHECK_INTERVAL_MS = 6 * 60 * 60 * 1000;
  const DEFAULT_SETTINGS = Object.freeze({ autoCheck: true, autoDownload: false, autoApply: true });

  const HOT_KEY = 'mfHotCache';
  const HOT_APPLIED = 'mfHotAppliedCommit';
  const MIRROR_KEY = 'mfMirrorCache';
  const MIRROR_BOOTSTRAP_RE = /^src\/Core\/(mirror|MirrorRunner|HotLoader|SplashScreen|SeasonalFlags)\.js$/;

  async function readHotList() {
    try {
      const response = await fetch(chrome.runtime.getURL('hotload.json'), { cache: 'no-store' });
      if (response.ok) {
        const json = await response.json();
        if (Array.isArray(json.hot)) {
          return json.hot.filter(e => e && typeof e.path === 'string');
        }
      }
    } catch (_) {}
    return [];
  }

  async function localFileSha(path) {
    try {
      const response = await fetch(chrome.runtime.getURL(path), { cache: 'no-store' });
      if (!response.ok) return null;
      return await gitBlobSha(await response.arrayBuffer());
    } catch (_) { return null; }
  }

  async function fetchRawText(commit, path) {
    const url = `https://raw.githubusercontent.com/${OWNER}/${REPO}/${commit}/${path}`;
    const response = await fetch(url, { cache: 'no-store' });
    if (!response.ok) throw new Error(`Raw ${response.status}`);
    const text = await response.text();
    if (!text) throw new Error('vacío');
    return text;
  }

  async function getHotCache() {
    const stored = await chrome.storage.local.get([HOT_KEY]);
    return stored[HOT_KEY] || { v: 1, commit: null, ts: 0, files: {}, guards: {}, ok: {} };
  }

  async function updateHotCache(remoteCommit, remoteTree, mirrorPaths) {
    const hotList = await readHotList();
    const cache = await getHotCache();
    if (!cache.ok || typeof cache.ok !== 'object') cache.ok = {};
    const treeMap = new Map(
      (remoteTree?.tree || [])
        .filter(item => item?.type === 'blob' && item?.path)
        .map(item => [item.path, item.sha])
    );
    // manifest modules move through the mirror (mfMirrorCache); hotload.json
    // only feeds extras that no manifest/mirror entry injects (e.g. SpiderBot)
    const mirrorSet = new Set(mirrorPaths || []);
    let changed = false;

    for (const entry of hotList) {
      const path = entry.path;
      if (mirrorSet.has(path)) {
        if (cache.files[path]) { delete cache.files[path]; changed = true; }
        continue;
      }
      const remoteSha = treeMap.get(path) || null;
      if (!remoteSha) {
        if (cache.files[path]) { delete cache.files[path]; changed = true; }
        continue;
      }
      const localSha = await localFileSha(path);
      if (localSha === remoteSha) {
        if (cache.files[path]) { delete cache.files[path]; changed = true; }
        continue;
      }
      try {
        cache.files[path] = await fetchRawText(remoteCommit, path);
        cache.guards[path] = Array.isArray(entry.guards) ? entry.guards : [];
        cache.ok[path] = Array.isArray(entry.ok) ? entry.ok : [];
        changed = true;
      } catch (_) {}
    }

    const listed = new Set(hotList.map(entry => entry.path));
    for (const path of Object.keys(cache.files)) {
      if (!listed.has(path)) { delete cache.files[path]; changed = true; }
    }

    cache.commit = remoteCommit || null;
    cache.ts = Date.now();
    await chrome.storage.local.set({ [HOT_KEY]: cache });

    await maybeApplyHotUpdate(remoteCommit, changed && Object.keys(cache.files).length);
    return cache;
  }

  function bucketizeContentScripts(manifest) {
    const buckets = { mainStart: [], isoStart: [], isoEnd: [] };
    const seen = new Set();
    for (const script of manifest?.content_scripts || []) {
      const bucket = script.world === 'MAIN' ? 'mainStart'
        : ((script.run_at || 'document_start') === 'document_end' ? 'isoEnd' : 'isoStart');
      for (const file of script?.js || []) {
        if (seen.has(file)) continue;
        seen.add(file);
        if (MIRROR_BOOTSTRAP_RE.test(file)) continue;
        buckets[bucket].push(file);
      }
    }
    return buckets;
  }

  async function getMirrorCache() {
    const stored = await chrome.storage.local.get([MIRROR_KEY]);
    return stored[MIRROR_KEY] || { v: 1, commit: null, ts: 0, buckets: null, files: {}, ok: {} };
  }

  async function fetchRemoteMirrorList(remoteCommit) {
    try {
      const json = JSON.parse(await fetchRawText(remoteCommit, 'mirror.json'));
      const out = { mainStart: [], isoStart: [], isoEnd: [] };
      for (const key of Object.keys(out)) {
        if (Array.isArray(json[key])) {
          out[key] = json[key].filter(p => typeof p === 'string' && p && p.indexOf('..') === -1);
        }
      }
      return (out.mainStart.length || out.isoStart.length || out.isoEnd.length) ? out : null;
    } catch (_) {
      return null;
    }
  }

  async function fetchRemoteOkMap(remoteCommit) {
    try {
      const json = JSON.parse(await fetchRawText(remoteCommit, 'hotload.json'));
      const out = {};
      for (const entry of json.hot || []) {
        if (entry && typeof entry.path === 'string' && Array.isArray(entry.ok)) out[entry.path] = entry.ok;
      }
      return out;
    } catch (_) {
      return {};
    }
  }

  async function updateMirrorCache(remoteCommit, remoteTree, buckets, okMap) {
    const cache = await getMirrorCache();
    if (!cache.files || typeof cache.files !== 'object') cache.files = {};
    if (!cache.ok || typeof cache.ok !== 'object') cache.ok = {};
    const order = [...(buckets.mainStart || []), ...(buckets.isoStart || []), ...(buckets.isoEnd || [])];
    if (cache.commit === remoteCommit && order.length) {
      cache.ts = Date.now();
      await chrome.storage.local.set({ [MIRROR_KEY]: cache });
      return { cache, changed: false };
    }
    const treeMap = new Map(
      (remoteTree?.tree || [])
        .filter(item => item?.type === 'blob' && item?.path)
        .map(item => [item.path, item.sha])
    );
    const wanted = new Set(order);
    let changed = false;

    for (const path of Object.keys(cache.files)) {
      if (!wanted.has(path)) { delete cache.files[path]; changed = true; }
    }
    for (const path of order) {
      const remoteSha = treeMap.get(path) || null;
      if (!remoteSha) {
        if (cache.files[path]) { delete cache.files[path]; changed = true; }
        continue;
      }
      const localSha = await localFileSha(path);
      if (localSha === remoteSha) {
        if (cache.files[path]) { delete cache.files[path]; changed = true; }
        continue;
      }
      try {
        cache.files[path] = await fetchRawText(remoteCommit, path);
        changed = true;
      } catch (_) {}
    }

    cache.buckets = buckets;
    cache.ok = okMap && typeof okMap === 'object' ? okMap : {};
    cache.commit = remoteCommit || null;
    cache.ts = Date.now();
    await chrome.storage.local.set({ [MIRROR_KEY]: cache });
    return { cache, changed };
  }

  async function maybeApplyHotUpdate(remoteCommit, changed) {
    if (!changed) return;
    const settings = await getSettings();
    const prev = (await chrome.storage.local.get([HOT_APPLIED]))[HOT_APPLIED] || '';
    const isNew = remoteCommit && prev !== remoteCommit;
    if (settings.autoApply && isNew) {
      await chrome.storage.local.set({ [HOT_APPLIED]: remoteCommit });
      try {
        const tabs = await chrome.tabs.query({ url: ['https://miniblox.io/*', 'https://miniblox.online/*'] });
        let playing = false;
        for (const tab of tabs) {
            if (/planet-|in game|playing/i.test(tab.title || '')) { playing = true; break; }
        }
        if (!playing) {
          for (const tab of tabs) { try { chrome.tabs.reload(tab.id); } catch (_) {} }
        } else {
            const st = (await chrome.storage.local.get(['mfUpdaterState'])).mfUpdaterState || {};
          await saveState({ ...st, updateAvailable: true, reason: 'hot', hotCommit: remoteCommit });
        }
      } catch (_) {}
    } else if (isNew) {
        const st = (await chrome.storage.local.get(['mfUpdaterState'])).mfUpdaterState || {};
      await saveState({ ...st, updateAvailable: true, reason: 'hot', hotCommit: remoteCommit });
    }
  }

  function versionParts(value) {
    return String(value || '0').split('.').map(part => Number.parseInt(part, 10) || 0);
  }

  function compareVersions(a, b) {
    const av = versionParts(a);
    const bv = versionParts(b);
    const length = Math.max(av.length, bv.length);
    for (let i = 0; i < length; i++) {
      const diff = (av[i] || 0) - (bv[i] || 0);
      if (diff) return diff > 0 ? 1 : -1;
    }
    return 0;
  }

  function toHex(buffer) {
    return Array.from(new Uint8Array(buffer), value => value.toString(16).padStart(2, '0')).join('');
  }

  async function gitBlobSha(buffer) {
    // compare against GitHub tree SHAs: normalize CRLF checkouts to the LF
    // blobs the repo stores, or every file looks modified on Windows
    // (la tregua entre windows y el ci, firmada aquí. por otros medios lleva
    // años sin cumplirse; el diff normalizado es el tratado definitivo.)
    const bytes = new Uint8Array(buffer);
    let crlf = 0;
    for (let i = 1; i < bytes.length; i++) {
      if (bytes[i] === 10 && bytes[i - 1] === 13) crlf++;
    }
    let view = bytes;
    if (crlf) {
      view = new Uint8Array(bytes.length - crlf);
      let j = 0;
      for (let i = 0; i < bytes.length; i++) {
        if (bytes[i] === 13 && i + 1 < bytes.length && bytes[i + 1] === 10) continue;
        view[j++] = bytes[i];
      }
    }
    const header = new TextEncoder().encode(`blob ${view.byteLength}\0`);
    const joined = new Uint8Array(header.byteLength + view.byteLength);
    joined.set(header, 0);
    joined.set(view, header.byteLength);
    return toHex(await crypto.subtle.digest('SHA-1', joined));
  }

  async function fetchJson(url) {
    const response = await fetch(url, {
      cache: 'no-store',
      headers: {
        Accept: 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28'
      }
    });
    if (!response.ok) throw new Error(`GitHub ${response.status}`);
    return response.json();
  }

  async function getSettings() {
    const stored = await chrome.storage.local.get(['mfUpdaterSettings']);
    return { ...DEFAULT_SETTINGS, ...(stored.mfUpdaterSettings || {}) };
  }

  async function readBuildInfo() {
    try {
      const response = await fetch(chrome.runtime.getURL('build.json'), { cache: 'no-store' });
      if (response.ok) return response.json();
    } catch (_) {}
    return { builtAt: null };
  }

  function trackedFilesFromManifest(manifest) {
    const files = new Set(['manifest.json']);
    if (manifest?.background?.service_worker) files.add(manifest.background.service_worker);
    for (const script of manifest?.content_scripts || []) {
      for (const file of script?.js || []) {
        // generated from mirror.json; its contents reach clients via mfMirrorCache
        if (file === 'src/Core/mirror.js') continue;
        files.add(file);
      }
    }
    return [...files].sort();
  }

  async function compareLocalWithTree(localManifest, remoteManifest, remoteTree) {
    const treeMap = new Map(
      (remoteTree?.tree || [])
        .filter(item => item?.type === 'blob' && item?.path)
        .map(item => [item.path, item.sha])
    );

    const localFiles = trackedFilesFromManifest(localManifest);
    const remoteFiles = trackedFilesFromManifest(remoteManifest);
    const allPaths = [...new Set([...localFiles, ...remoteFiles])].sort();
    const changed = [];

    for (const path of allPaths) {
      if (!localFiles.includes(path) || !remoteFiles.includes(path)) {
        changed.push(path);
        continue;
      }

      const remoteSha = treeMap.get(path);
      if (!remoteSha) {
        changed.push(path);
        continue;
      }

      try {
        const response = await fetch(chrome.runtime.getURL(path), { cache: 'no-store' });
        if (!response.ok) {
          changed.push(path);
          continue;
        }
        const localSha = await gitBlobSha(await response.arrayBuffer());
        if (localSha !== remoteSha) changed.push(path);
      } catch (_) {
        changed.push(path);
      }
    }

    return { matches: changed.length === 0, changedFiles: changed };
  }

  async function updateBadge(state) {
    try {
      await chrome.action.setBadgeText({ text: state?.updateAvailable ? 'UP' : '' });
      if (state?.updateAvailable) {
        await chrome.action.setBadgeBackgroundColor({ color: '#7c3aed' });
      }
    } catch (_) {}
  }

  async function saveState(state) {
    await chrome.storage.local.set({ mfUpdaterState: state });
    await updateBadge(state);
    return state;
  }

  async function downloadLatest(state) {
    const current = state || (await chrome.storage.local.get(['mfUpdaterState'])).mfUpdaterState || {};
    const short = String(current.remoteCommit || 'main').slice(0, 7);
    const filename = `MiniFeather-Client-${current.remoteVersion || chrome.runtime.getManifest().version}-${short}.zip`;
    const id = await chrome.downloads.download({
      url: DOWNLOAD_URL,
      filename,
      saveAs: false,
      conflictAction: 'uniquify'
    });
    await chrome.storage.local.set({ mfUpdaterLastDownloadedCommit: current.remoteCommit || '' });
    return id;
  }

  async function checkForUpdate(force) {
    const previous = (await chrome.storage.local.get(['mfUpdaterState', 'mfUpdaterLastMatchedCommit']));
    const previousState = previous.mfUpdaterState || null;
    const now = Date.now();

    if (!force && previousState?.checkedAt && now - previousState.checkedAt < CHECK_INTERVAL_MS) {
      return previousState;
    }

    const localManifest = chrome.runtime.getManifest();
    const localVersion = localManifest.version || '0.0.0';
    const buildInfo = await readBuildInfo();

    try {
      const commit = await fetchJson(`${API_BASE}/commits/${encodeURIComponent(BRANCH)}?t=${now}`);
      const remoteCommit = commit.sha || '';
      const remoteCommitDate = commit?.commit?.committer?.date || commit?.commit?.author?.date || null;
      const remoteMessage = String(commit?.commit?.message || '').split('\n')[0].slice(0, 160);
      const remoteTree = await fetchJson(`${API_BASE}/git/trees/${encodeURIComponent(remoteCommit)}?recursive=1&t=${now}`);

      const manifestResponse = await fetch(`${RAW_MANIFEST}?t=${now}`, { cache: 'no-store' });
      if (!manifestResponse.ok) throw new Error(`Manifest ${manifestResponse.status}`);
      const remoteManifest = await manifestResponse.json();
      const remoteVersion = remoteManifest.version || '0.0.0';

      const comparison = await compareLocalWithTree(localManifest, remoteManifest, remoteTree);
      const remoteMirror = await fetchRemoteMirrorList(remoteCommit);
      const mirrorBuckets = remoteMirror || bucketizeContentScripts(remoteManifest);
      const mirrorPaths = [...mirrorBuckets.mainStart, ...mirrorBuckets.isoStart, ...mirrorBuckets.isoEnd];
      const okMap = await fetchRemoteOkMap(remoteCommit);
      let hotCache = null;
      try { hotCache = await updateHotCache(remoteCommit, remoteTree, mirrorPaths); } catch (_) {}
      let mirrorResult = null;
      try {
        mirrorResult = await updateMirrorCache(remoteCommit, remoteTree, mirrorBuckets, okMap);
        await maybeApplyHotUpdate(remoteCommit, mirrorResult.changed);
      } catch (_) {}
      const versionNewer = compareVersions(remoteVersion, localVersion) > 0;
      const builtAtMs = buildInfo?.builtAt ? Date.parse(buildInfo.builtAt) : NaN;
      const remoteDateMs = remoteCommitDate ? Date.parse(remoteCommitDate) : NaN;
      const lastMatchedCommit = previous.mfUpdaterLastMatchedCommit || '';

      let updateAvailable = false;
      let reason = 'current';
      const prevReason = previousState?.reason || '';
      const prevUpdate = !!previousState?.updateAvailable;

      if (comparison.matches) {
        reason = 'current';
        await chrome.storage.local.set({ mfUpdaterLastMatchedCommit: remoteCommit });
      } else if (versionNewer) {
        updateAvailable = true;
        reason = 'version';
      } else if (lastMatchedCommit && remoteCommit && remoteCommit !== lastMatchedCommit) {
        updateAvailable = true;
        reason = 'build';
      } else if (Number.isFinite(builtAtMs) && Number.isFinite(remoteDateMs) && remoteDateMs > builtAtMs + 60000) {
        updateAvailable = true;
        reason = 'build';
      } else if (prevReason === 'hot' && hotCache && !Object.keys(hotCache.files || {}).length) {
          reason = 'current';
      } else {
        reason = 'local_modified';
      }

      const state = {
        success: true,
        checkedAt: now,
        installedVersion: localVersion,
        remoteVersion,
        remoteCommit,
        remoteShortCommit: remoteCommit.slice(0, 7),
        remoteCommitDate,
        remoteMessage,
        updateAvailable,
        reason,
        filesMatch: comparison.matches,
        changedFiles: comparison.changedFiles.slice(0, 12),
        hotFiles: hotCache ? Object.keys(hotCache.files || {}).length : 0,
        hotCommit: hotCache?.commit || null,
        mirrorFiles: mirrorResult ? Object.keys(mirrorResult.cache.files || {}).length : 0,
        mirrorCommit: mirrorResult?.cache.commit || null,
        repositoryUrl: REPOSITORY_URL,
        downloadUrl: DOWNLOAD_URL
      };

      await saveState(state);

      const settings = await getSettings();
      if (updateAvailable && settings.autoDownload) {
        const lastDownload = (await chrome.storage.local.get(['mfUpdaterLastDownloadedCommit'])).mfUpdaterLastDownloadedCommit || '';
        if (!remoteCommit || lastDownload !== remoteCommit) {
          try { await downloadLatest(state); } catch (_) {}
        }
      }

      return state;
    } catch (error) {
      return saveState({
        ...(previousState || {}),
        success: false,
        checkedAt: now,
        installedVersion: localVersion,
        updateAvailable: false,
        reason: 'error',
        error: String(error?.message || error),
        repositoryUrl: REPOSITORY_URL,
        downloadUrl: DOWNLOAD_URL
      });
    }
  }

  async function ensureAlarm() {
    try {
      const existing = await chrome.alarms.get(ALARM_NAME);
      if (!existing) chrome.alarms.create(ALARM_NAME, { periodInMinutes: 360 });
    } catch (_) {}
  }

  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {

    if (message?.type === 'mfHot:sync') {
      getHotCache()
        .then(cache => sendResponse({
          success: true,
          commit: cache.commit,
          files: cache.files || {},
          guards: cache.guards || {},
          ok: cache.ok || {}
        }))
        .catch(error => sendResponse({ success: false, error: String(error?.message || error) }));
      return true;
    }

    if (message?.type === 'mfMirror:sync') {
      getMirrorCache()
        .then(cache => sendResponse({
          success: true,
          commit: cache.commit,
          buckets: cache.buckets || null,
          files: cache.files || {},
          ok: cache.ok || {}
        }))
        .catch(error => sendResponse({ success: false, error: String(error?.message || error) }));
      return true;
    }

    // CSP rescue (ver MirrorRunner.js): la página bloqueó los inline scripts
    // del mirror; se re-ejecutan los archivos del paquete en world MAIN con
    // executeScript, exento de la csp del documento. whitelist: solo paths
    // listados en mirror.json/mainStart, nada de rutas arbitrarias.
    if (message?.type === 'MF_CSP_RESCUE') {
      (async () => {
        try {
          const tabId = sender?.tab?.id;
          if (typeof tabId !== 'number' || !Array.isArray(message.paths) || !message.paths.length) {
            sendResponse({ injected: 0 });
            return;
          }
          const mirrorMeta = await fetch(chrome.runtime.getURL('mirror.json'))
            .then(r => (r.ok ? r.json() : null)).catch(() => null);
          const allowed = new Set(Array.isArray(mirrorMeta?.mainStart) ? mirrorMeta.mainStart : []);
          const files = message.paths.filter(p =>
            typeof p === 'string' && allowed.has(p) && !p.includes('..'));
          if (!files.length) { sendResponse({ injected: 0 }); return; }
          await chrome.scripting.executeScript({ target: { tabId }, world: 'MAIN', files });
          sendResponse({ injected: files.length });
        } catch (error) {
          sendResponse({ injected: 0, error: String(error?.message || error) });
        }
      })();
      return true;
    }

    if (!message?.type?.startsWith?.('mfUpdater:')) return;

    (async () => {
      if (message.type === 'mfUpdater:getState') {
        const data = await chrome.storage.local.get(['mfUpdaterState', 'mfUpdaterSettings']);
        sendResponse({ success: true, state: data.mfUpdaterState || null, settings: { ...DEFAULT_SETTINGS, ...(data.mfUpdaterSettings || {}) } });
        return;
      }

      if (message.type === 'mfUpdater:check') {
        const state = await checkForUpdate(message.force !== false);
        sendResponse({ success: true, state, settings: await getSettings() });
        return;
      }

      if (message.type === 'mfUpdater:setSettings') {
        const current = await getSettings();
        const next = { ...current, ...(message.settings || {}) };
        await chrome.storage.local.set({ mfUpdaterSettings: next });
        await ensureAlarm();
        sendResponse({ success: true, settings: next });
        return;
      }

      if (message.type === 'mfUpdater:download') {
        const id = await downloadLatest();
        sendResponse({ success: true, downloadId: id });
        return;
      }

      sendResponse({ success: false, error: 'Unknown updater request' });
    })().catch(error => sendResponse({ success: false, error: String(error?.message || error) }));

    return true;
  });

  chrome.alarms.onAlarm.addListener(async alarm => {
    if (alarm?.name !== ALARM_NAME) return;
    const settings = await getSettings();
    if (settings.autoCheck) await checkForUpdate(false);
  });

  chrome.runtime.onInstalled.addListener(async () => {
    await ensureAlarm();
    const settings = await getSettings();
    if (settings.autoCheck) await checkForUpdate(true);
  });

  chrome.runtime.onStartup.addListener(async () => {
    await ensureAlarm();
    const settings = await getSettings();
    if (settings.autoCheck) await checkForUpdate(false);
  });

  ensureAlarm();
  })();

  const NTFY_HTTP_BASE = "https://ntfy.sh";
  const CLIENT_CHAT_TOPIC = "mfcc-7f41c6d8b92e4a63b5f1-global-v2";
  const CLIENT_CHAT_SIGNAL_PORT = "minifeather-client-chat-signal";
  const VOICE_SIGNAL_TOPIC = "mfvoice-v1-37b1d90a6e4c";
  const VOICE_SIGNAL_PORT = "minifeather-voice-signal";
  const LOCAL_GAMES_NETWORK_PORT = "minifeather-localgames-network";

  function ntfySafeTopic(value) {
  return String(value || "").replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 120);
  }

  function ntfyWsUrl(topic, since = "30s") {
  const safe = ntfySafeTopic(topic);
  const query = new URLSearchParams({ since: String(since || "30s") });
  return `wss://ntfy.sh/${safe}/ws?${query}`;
  }

  function ntfyNetworkOnline() {
  return typeof navigator === "undefined" || navigator.onLine !== false;
  }

  function ntfyRetryDelay(failures) {
  return Math.min(60000, 1500 * (2 ** Math.min(Math.max(0, failures), 6)));
  }

  async function ntfyPublish(topic, message, signal) {
  const safe = ntfySafeTopic(topic);
  if (!safe) throw new Error("INVALID_TOPIC");
  if (!ntfyNetworkOnline()) throw new Error("NETWORK_OFFLINE");
  const requestController = new AbortController();
  const forwardAbort = () => requestController.abort(signal?.reason);
  const timeout = setTimeout(() => requestController.abort("PUBLISH_TIMEOUT"), 9000);
  signal?.addEventListener?.("abort", forwardAbort, { once: true });

  try {
    const response = await fetch(`${NTFY_HTTP_BASE}/${safe}`, {
      method: "POST",
      headers: {
        "Content-Type": "text/plain;charset=UTF-8",
        "Cache": "no",
        "Firebase": "no"
      },
      body: String(message || ""),
      cache: "no-store",
      signal: requestController.signal
    });
    if (!response.ok) throw new Error(`HTTP_${response.status}`);
  } finally {
    clearTimeout(timeout);
    signal?.removeEventListener?.("abort", forwardAbort);
  }
  }

  function openNtfySocket(topic, since, handlers) {
  const safe = ntfySafeTopic(topic);
  if (!safe) throw new Error("INVALID_TOPIC");

  const socket = new WebSocket(ntfyWsUrl(safe, since));
  socket.addEventListener("open", () => handlers.open?.());
  socket.addEventListener("message", event => {
    let packet;
    try { packet = JSON.parse(String(event.data || "")); } catch (_) { return; }
    if (packet?.event === "message" && packet.message != null) handlers.message?.(packet);
  });
  socket.addEventListener("error", () => handlers.error?.());
  socket.addEventListener("close", () => handlers.close?.());
  return socket;
  }

  chrome.runtime.onConnect.addListener(port => {
  if (port.name === CLIENT_CHAT_SIGNAL_PORT || port.name === VOICE_SIGNAL_PORT) {
    const topic = port.name === VOICE_SIGNAL_PORT ? VOICE_SIGNAL_TOPIC : CLIENT_CHAT_TOPIC;
    const controller = new AbortController();
    let stopped = false;
    let socket = null;
    let reconnectTimer = 0;
    let failures = 0;

    const notify = message => {
      try { port.postMessage(message); } catch (_) {}
    };

    const scheduleReconnect = () => {
      if (stopped) return;
      clearTimeout(reconnectTimer);
      reconnectTimer = setTimeout(connect, ntfyNetworkOnline()
        ? ntfyRetryDelay(failures++) : 15000);
    };

    const connect = () => {
      if (stopped) return;
      if (socket && [WebSocket.OPEN, WebSocket.CONNECTING].includes(socket.readyState)) return;
      if (!ntfyNetworkOnline()) {
        notify({ type: "offline", error: "NETWORK_OFFLINE" });
        scheduleReconnect();
        return;
      }
      try {
        const current = openNtfySocket(topic, port.name === VOICE_SIGNAL_PORT ? "5s" : "45s", {
          open() {
            if (socket !== current) return;
            failures = 0;
            notify({ type: "ready" });
          },
          message(packet) {
            if (socket !== current) return;
            let signal;
            try { signal = JSON.parse(String(packet.message || "")); } catch (_) { return; }
            notify({ type: "signal", signal });
          },
          error() {
            if (socket !== current) return;
            notify({ type: "offline", error: "WEBSOCKET_ERROR" });
          },
          close() {
            if (stopped || socket !== current) return;
            socket = null;
            notify({ type: "offline", error: "WEBSOCKET_CLOSED" });
            scheduleReconnect();
          }
        });
        socket = current;
      } catch (_) {
        notify({ type: "offline", error: "WEBSOCKET_UNAVAILABLE" });
        scheduleReconnect();
      }
    };

    const onOnline = () => {
      clearTimeout(reconnectTimer);
      reconnectTimer = 0;
      connect();
    };
    globalThis.addEventListener?.("online", onOnline);

    port.onMessage.addListener(message => {
      if (message?.type === "ping") return;
      if (message?.type !== "publish" || !message.payload) return;
      void ntfyPublish(topic, JSON.stringify(message.payload), controller.signal)
        .catch(() => notify({ type: "offline", error: "PUBLISH_FAILED" }));
    });

    port.onDisconnect.addListener(() => {
      stopped = true;
      clearTimeout(reconnectTimer);
      globalThis.removeEventListener?.("online", onOnline);
      controller.abort();
      try { socket?.close(); } catch (_) {}
      socket = null;
    });

    connect();
    return;
  }

  if (port.name !== LOCAL_GAMES_NETWORK_PORT) return;

  const controller = new AbortController();
  const subscriptions = new Map();
  let stopped = false;

  const notify = message => {
    try { port.postMessage(message); } catch (_) {}
  };

  const stopSubscription = topic => {
    const entry = subscriptions.get(topic);
    if (!entry) return;
    subscriptions.delete(topic);
    clearTimeout(entry.reconnectTimer);
    try { entry.socket?.close(); } catch (_) {}
  };

  const startSubscription = (topic, since = "30s") => {
    const safe = ntfySafeTopic(topic);
    if (!safe || stopped) return;

    const existing = subscriptions.get(safe);
    if (existing?.socket && [WebSocket.OPEN, WebSocket.CONNECTING].includes(existing.socket.readyState)) {
      notify({ type: "subscribed", topic: safe });
      return;
    }

    if (existing) stopSubscription(safe);

    const entry = {
      socket: null,
      reconnectTimer: 0,
      failures: 0,
      since: String(since || "30s")
    };
    subscriptions.set(safe, entry);

    const scheduleReconnect = () => {
      if (stopped || subscriptions.get(safe) !== entry) return;
      clearTimeout(entry.reconnectTimer);
      entry.reconnectTimer = setTimeout(connect, ntfyNetworkOnline()
        ? ntfyRetryDelay(entry.failures++) : 15000);
    };

    const connect = () => {
      if (stopped || subscriptions.get(safe) !== entry) return;
      if (entry.socket && [WebSocket.OPEN, WebSocket.CONNECTING].includes(entry.socket.readyState)) return;
      if (!ntfyNetworkOnline()) {
        notify({ type: "topic-offline", topic: safe });
        scheduleReconnect();
        return;
      }
      try {
        const current = openNtfySocket(safe, entry.since, {
          open() {
            if (subscriptions.get(safe) !== entry || entry.socket !== current) return;
            entry.failures = 0;
            entry.since = "30s";
            notify({ type: "subscribed", topic: safe });
          },
          message(packet) {
            if (subscriptions.get(safe) !== entry || entry.socket !== current) return;
            notify({
              type: "event",
              topic: safe,
              id: String(packet.id || ""),
              message: String(packet.message || "")
            });
          },
          error() {
            if (subscriptions.get(safe) !== entry || entry.socket !== current) return;
            notify({ type: "topic-offline", topic: safe });
          },
          close() {
            if (stopped || subscriptions.get(safe) !== entry || entry.socket !== current) return;
            entry.socket = null;
            scheduleReconnect();
          }
        });
        entry.socket = current;
      } catch (_) {
        scheduleReconnect();
      }
    };

    connect();
  };

  const onOnline = () => {
    for (const [topic, entry] of [...subscriptions]) {
      clearTimeout(entry.reconnectTimer);
      entry.reconnectTimer = 0;
      if (!entry.socket || entry.socket.readyState === WebSocket.CLOSED) {
        startSubscription(topic, entry.since);
      }
    }
  };
  globalThis.addEventListener?.("online", onOnline);

  port.onMessage.addListener(message => {
    if (!message || typeof message !== "object") return;
    if (message.type === "ping") return;

    if (message.type === "subscribe") {
      startSubscription(message.topic, message.since);
      return;
    }

    if (message.type === "unsubscribe") {
      stopSubscription(ntfySafeTopic(message.topic));
      return;
    }

    if (message.type === "publish") {
      const requestId = String(message.requestId || "");
      void ntfyPublish(message.topic, message.message, controller.signal)
        .then(() => notify({ type: "published", requestId, ok: true }))
        .catch(error => notify({
          type: "published",
          requestId,
          ok: false,
          error: String(error?.message || error || "PUBLISH_FAILED")
        }));
    }
  });

  port.onDisconnect.addListener(() => {
    stopped = true;
    globalThis.removeEventListener?.("online", onOnline);
    controller.abort();
    for (const topic of [...subscriptions.keys()]) stopSubscription(topic);
  });
});
