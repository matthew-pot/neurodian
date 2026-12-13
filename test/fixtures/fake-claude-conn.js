#!/usr/bin/env node
// A stand-in for claude in the connector tests (2.53.0): answers initialize and mcp_status, asks to use the tools named
// in FAKE_ASK one by one, and ends with a result whose structured_output tells what was allowed. Its arguments go to FAKE_ARGS.
'use strict';
const fs=require('fs'),readline=require('readline');
if(process.env.FAKE_ARGS)fs.writeFileSync(process.env.FAKE_ARGS,JSON.stringify(process.argv.slice(2)));
const out=o=>process.stdout.write(JSON.stringify(o)+'\n');
const servers=[
  {name:'claude.ai Gmail',status:'connected',tools:[{name:'search_threads',annotations:{readOnly:true}},{name:'send_message',annotations:{}},{name:'trash_thread',annotations:{destructive:true}},{name:'create_draft',annotations:{}}]},
  {name:'claude.ai Notion',status:'connected',tools:[{name:'notion-search',annotations:{readOnly:true}}]},
  {name:'plugin:x:mail',status:'needs-auth'}];
let status=0;const ask=(process.env.FAKE_ASK||'').split(',').filter(Boolean),pending=new Map(),done=[];
let i=0;
function next(){
  if(process.env.FAKE_PARALLEL && i===0 && ask.length){for(;i<ask.length;i++){const id='perm-'+i;pending.set(id,ask[i]);out({type:'control_request',request_id:id,request:{subtype:'can_use_tool',tool_name:ask[i],input:{q:ask[i]}}});}return;}
  if(pending.size)return;
  if(i<ask.length){const id='perm-'+i;pending.set(id,ask[i]);out({type:'control_request',request_id:id,request:{subtype:'can_use_tool',tool_name:ask[i],input:{q:ask[i]}}});i++;return;}
  out({type:'result',subtype:'success',is_error:false,result:'',structured_output:{text:done.join(' ')}});
}
readline.createInterface({input:process.stdin}).on('line',line=>{
  const m=JSON.parse(line);
  if(m.type==='control_request'){
    const st=m.request.subtype==='mcp_status';
    if(st)status++;
    out({type:'control_response',response:{subtype:'success',request_id:m.request_id,response:st?{mcpServers:status<2?servers.map(s=>({...s,status:'pending',tools:[]})):servers}:{}}});
  }
  else if(m.type==='control_response'){
    const t=pending.get(m.response.request_id);pending.delete(m.response.request_id);
    done.push(t.split('__').pop()+':'+m.response.response.behavior);next();
  }
  else if(m.type==='user')next();
});
