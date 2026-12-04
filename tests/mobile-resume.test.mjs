import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
let sequence=0;const timers=new Map();
const win={setTimeout(fn){const id=++sequence;timers.set(id,fn);return id;},clearTimeout(id){timers.delete(id);}};
const module={exports:{}};
const source=fs.readFileSync(new URL('../src/lib/utils/events_manager.ts',import.meta.url),'utf8');
vm.runInNewContext(ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,{module,exports:module.exports,window:win,activeDocument:{visibilityState:'visible'},require(id){if(id==='obsidian')return {Platform:{isMobile:true}};return {dump(){}};}});
let calls=0,connected=false;
const manager=new module.exports.EventManager({settings:{},websocket:{isConnected:()=>connected,triggerReconnect(){calls++;}}});
function flush(){const pending=[...timers.values()];timers.clear();pending.forEach(fn=>fn());}
manager.onWindowFocus();manager.onVisibilityChange();flush();
assert.equal(calls,1,'focus + visibility must reconnect once');
connected=true;manager.onWindowFocus();manager.onVisibilityChange();flush();
assert.equal(calls,1,'healthy socket must remain connected');
connected=false;manager.onWindowFocus();manager.stop();flush();
assert.equal(calls,1,'unload must cancel pending reconnect');
console.log('PASS: duplicate foreground events, healthy socket, unload cancellation');
