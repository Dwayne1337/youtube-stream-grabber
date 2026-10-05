import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
const require=createRequire(import.meta.url);
const G=require('./yt_live_link_saver.js');
const U=require('@local/youtube-utilities');
function fixture(t) { const root=fs.mkdtempSync(path.join(os.tmpdir(),'youtube-grabber-')); t.after(()=>fs.rmSync(root,{ recursive:true,force:true })); return root; }
test('live candidate metadata batches across channels and persists stable IDs',async t=>{
  const root=fixture(t),output=path.join(root,'links'),id1='UCabcdefghijklmnopqrstuv',id2='UCbcdefghijklmnopqrstuvw'; const args=G.parseArgs(['--api-key','fixture','--channels',id1+','+id2,'--output',output,'--quiet']);
  const state={ channelIdByInput:new Map([[id1,id1],[id2,id2]]),uploadsPlaylistIdByChannelId:new Map([[id1,'uploads1'],[id2,'uploads2']]),knownLiveVideoIdsByChannelId:new Map(),oauth:{},discoveryFile:path.join(root,'discovery') }; const calls=[];
  t.mock.method(globalThis,'fetch',async url=>{ url=new URL(url); calls.push(url); if(url.pathname.endsWith('/playlistItems')) return Response.json({ items:[{ contentDetails:{ videoId:url.searchParams.get('playlistId')==='uploads1' ? 'abcdefghijk' : 'bcdefghijkl' } }] }); if(url.pathname.endsWith('/videos')) return Response.json({ items:[{ id:'abcdefghijk',snippet:{ liveBroadcastContent:'live' } }] }); throw new Error('Unexpected API call'); });
  assert.equal(await G.runOnce(args,state),0); assert.equal(calls.filter(url=>url.pathname.endsWith('/videos')).length,1); assert.match(calls.find(url=>url.pathname.endsWith('/videos')).searchParams.get('id'),/abcdefghijk,bcdefghijkl/); assert.match(fs.readFileSync(output,'utf8'),/abcdefghijk/); assert.equal(JSON.parse(fs.readFileSync(state.discoveryFile,'utf8')).uploads.length,2);
});
test('local downstream outage preserves outbox and retries without losing events',async t=>{
  const directory=fixture(t); const event={ videoId:'abcdefghijk',sourceId:'playlist',published:'2026-10-04T00:00:00Z',updated:'2026-10-04T00:00:00Z' };
  assert.equal(await U.publishLocalEvent(event,{ directory,endpoint:'http://127.0.0.1:1/events',token:'token',fetchImpl:async()=>{ throw new Error('offline'); } }),0); assert.equal(fs.readdirSync(directory).length,1);
  assert.equal(await U.flushLocalEvents({ directory,endpoint:'http://127.0.0.1:1/events',token:'token',fetchImpl:async()=>new Response('',{ status:202 }) }),1); assert.equal(fs.readdirSync(directory).length,0);
});
test('parallel OAuth refreshes coalesce and keep token expiry cache',async t=>{
  let calls=0; t.mock.method(globalThis,'fetch',async()=>{ calls++; return Response.json({ access_token:'access',expires_in:3600 }); }); const state={ oauth:{} },oauth={ clientId:'client',clientSecret:'secret',refreshToken:'refresh' };
  assert.deepEqual(await Promise.all([G.getYouTubeAccessToken(oauth,state,{ timeoutSeconds:10 }),G.getYouTubeAccessToken(oauth,state,{ timeoutSeconds:10 })]),['access','access']); assert.equal(await G.getYouTubeAccessToken(oauth,state,{ timeoutSeconds:10 }),'access'); assert.equal(calls,1);
});
