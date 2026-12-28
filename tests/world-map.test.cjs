const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const source = fs.readFileSync(require.resolve('../src/World/WorldMap.js'), 'utf8');
function fixture() {
  const loaded = new Map();
  const world = {
    isChunkLoaded: (x,z) => loaded.has(x+','+z),
    getChunkByID: (x,z) => loaded.get(x+','+z)
  };
  const game = {world, player:{pos:{x:-1,y:10,z:0}},serverInfo:{serverId:'demo'}};
  let tick, now = 0;
  const handlers = {};
  const ctx = {window:{__mfGame:game}, document:{addEventListener(k,fn){handlers[k]=fn}},
    performance:{now:()=>now}, console, setInterval(fn){tick=fn;return 1}};
  vm.runInNewContext(source.replace('    startBackgroundScan();','    window.inspect = {getCurrentCache, tr}; startBackgroundScan();'),ctx);
  const grass = {name:'minecraft:grass_block'};
  const water = {name:'water'};
  const air = {isAir:()=>true};
  function chunk(block) {
    return {getTopFilledSegment:()=>0,getBlockState:({x,y,z})=>({block:y>8?air:block || (x===-1 && z===0 ? water:grass)})};
  }
  return {game,world,loaded,chunk,handlers,api:ctx.window.MF_WORLD_MAP,...ctx.window.inspect,
    sweep(){for(let i=0;i<8;i++)tick()}, advance(){now+=31000}};
}
test('stationary player receives late chunks, skips dummy chunks and retains explored terrain',()=>{
  const f=fixture();
  f.loaded.set('-1,0',f.chunk());
  f.loaded.set('0,0',{isDummyChunk:true});
  f.sweep();
  assert.equal(f.api.chunkCount,1);
  const pixels=f.getCurrentCache().get('-1,0').pixels;
  assert.deepEqual([...pixels.slice(0,4)],[90,143,58,255]);
  assert.deepEqual([...pixels.slice(60,64)],[58,111,205,255]);
  f.loaded.set('0,0',f.chunk());
  f.sweep();
  assert.equal(f.api.chunkCount,2);
  f.loaded.delete('-1,0');
  f.loaded.set('0,0',f.chunk({name:'sand'}));
  f.advance(); f.sweep();
  assert.equal(f.api.chunkCount,2);
  assert.deepEqual([...f.getCurrentCache().get('0,0').pixels.slice(0,3)],[230,216,160]);
  f.world.dimensionId=1; f.sweep();
  assert.equal(f.api.chunkCount,1);
  f.game.serverInfo.serverId='other'; f.loaded.clear(); f.sweep();
  assert.equal(f.api.chunkCount,0);
});
test('map labels resolve the selected language and fall back to English',()=>{
  const f=fixture();
  f.handlers['minifeather:language-config']({detail:JSON.stringify({language:'es',strings:{worldMap:{es:'Mapa',en:'Map'},worldMapClose:{en:'Close'}}})});
  assert.equal(f.tr('worldMap'),'Mapa');
  assert.equal(f.tr('worldMapClose'),'Close');
});
