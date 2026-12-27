'use strict';

(() => {
  const URL = 'https://yjyxsvaaegachmiddtqx.supabase.co';
  const KEY = 'sb_publishable_gI7_mxOvB2CBzz9XCkORFw_qTQyXaMa';
  const $ = (id) => document.getElementById(id);
  const stage = $('gameStage');
  const panel = $('matchPanel');
  const joinMessage = $('joinMessage');
  const nameInput = $('playerName');
  const NAMES = { reaction:'Reflex Royale', connect4:'Connect Four', tictactoe:'Neon Tic-Tac-Toe', wordblitz:'Word Blitz', memory:'Memory Sprint' };
  const WORDS = [
    { scramble:'RABIN', answer:'brain', clue:'The organ that helps you think.' },
    { scramble:'TLOACSA', answer:'coastal', clue:'Related to the sea or shore.' },
    { scramble:'NATPLE', answer:'planet', clue:'A world that orbits a star.' },
    { scramble:'HGTNILNIG', answer:'lightning', clue:'A bright flash during a storm.' },
    { scramble:'LPREOAV', answer:'overlap', clue:'To partly cover something.' },
    { scramble:'ERATUN', answer:'nature', clue:'The living world around us.' },
    { scramble:'MTOERE', answer:'meteor', clue:'A streak of light in the night sky.' },
    { scramble:'YMNPHOSY', answer:'symphony', clue:'A long musical work for an orchestra.' }
  ];
  const CUES = ['NOVA','GOLD','PULSE','ORBIT','SPARK','COMET'];
  let client = null, room = null;
  let reactionTimer = null, reactionEndTimer = null, reactionActive = false;
  let reactionStartedAt = 0, armedRound = 0, memoryLocal = null, memoryHideTimer = null;

  function el(tag, cls, text) {
    const item = document.createElement(tag);
    if (cls) item.className = cls;
    if (text !== undefined && text !== null) item.textContent = String(text);
    return item;
  }
  function btn(text, cls, action) {
    const item = el('button', cls || 'stage-action', text);
    item.type = 'button';
    item.addEventListener('click', action);
    return item;
  }
  function status(message, error) {
    joinMessage.textContent = message || '';
    joinMessage.classList.toggle('error', Boolean(error));
  }
  function player() {
    return nameInput.value.trim().replace(/[^\p{L}\p{N} _.-]/gu, '').slice(0,18) || 'Guest Player';
  }
  function code() {
    const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    const bytes = new Uint8Array(12);
    if (window.crypto && window.crypto.getRandomValues) window.crypto.getRandomValues(bytes);
    else for (let i=0;i<bytes.length;i+=1) bytes[i]=Math.floor(Math.random()*256);
    return Array.from(bytes, (v) => alphabet[v % alphabet.length]).join('');
  }
  function id() {
    return window.crypto && window.crypto.randomUUID ? window.crypto.randomUUID() : code()+'-'+Date.now().toString(36);
  }
  function initial(game) {
    if (game==='tictactoe') return {board:Array(9).fill(0),turn:1,moves:0,winner:0,draw:false,finished:false};
    if (game==='connect4') return {board:Array(42).fill(0),turn:1,moves:0,winner:0,draw:false,finished:false};
    if (game==='wordblitz') return {index:0,scores:[0,0],finished:false,winner:0,notice:'First correct answer wins the point.'};
    if (game==='memory') return {finished:false,results:[null,null],winner:0};
    return {round:1,rounds:5,phase:'waiting',cueAt:0,cue:'',results:[null,null],wins:[0,0],roundWinners:[],finished:false,winner:0};
  }
  function clearTimers() {
    [reactionTimer,reactionEndTimer,memoryHideTimer].forEach((t)=>{if(t!==null)window.clearTimeout(t);});
    reactionTimer=null;reactionEndTimer=null;memoryHideTimer=null;
    reactionActive=false;reactionStartedAt=0;armedRound=0;memoryLocal=null;
  }
  async function removeRoom() {
    clearTimers();
    if (room && room.channel && client) {
      try { await client.removeChannel(room.channel); } catch (error) { /* channel may already be closed */ }
    }
    room=null;
  }
  function roomStatus(message) { $('roomStatus').textContent=message; }
  function localIndex() { return room && room.role===2 ? 1 : 0; }
  function rivalName() { return room && room.opponentName ? room.opponentName : 'Waiting for player'; }
  async function send(type,data) {
    if (!room || !room.channel) return;
    try {
      await room.channel.send({type:'broadcast',event:'arcade',payload:Object.assign({type:type,sender:room.playerId},data||{})});
    } catch (error) { roomStatus('Connection interrupted. Check your internet and reconnect.'); }
  }
  function renderVersus() {
    $('playerOneName').textContent=room && room.role===2 ? rivalName() : room ? room.playerName : 'Player One';
    $('playerTwoName').textContent=room && room.role===2 ? room.playerName : room ? rivalName() : 'Waiting for player';
    $('playerTwoLabel').textContent=room && room.opponentId ? (room.role===2?'YOU · PLAYER TWO':'CONNECTED · PLAYER TWO') : 'INVITE A FRIEND';
  }
  function scrollToMatch() {
    panel.hidden=false;renderVersus();panel.scrollIntoView({behavior:'smooth',block:'start'});
  }
  function message(text) { stage.replaceChildren(el('p','stage-message',text)); }

  async function openRoom(game,roomCode,role) {
    if (!window.supabase || typeof window.supabase.createClient!=='function') throw new Error('The live game service did not load. Refresh the page and try again.');
    if (!client) client=window.supabase.createClient(URL,KEY,{
      auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false},
      realtime:{params:{eventsPerSecond:15}}
    });
    await removeRoom();
    room={game:game,code:roomCode,role:role,playerId:id(),playerName:player(),opponentId:null,opponentName:'',channel:null,state:null};
    $('matchTitle').textContent=NAMES[game];
    $('roomCodeDisplay').textContent=roomCode;
    roomStatus(role===1?'Opening your invite room…':'Connecting to your friend…');
    scrollToMatch();
    room.channel=client.channel('onewall-arcade:'+roomCode,{config:{private:false,broadcast:{ack:true,self:false}}});
    room.channel.on('broadcast',{event:'arcade'},(packet)=>handle(packet && packet.payload ? packet.payload : packet));
    await new Promise((resolve,reject)=>{
      let done=false;
      room.channel.subscribe((s)=>{
        if(s==='SUBSCRIBED'&&!done){done=true;resolve();}
        else if(['CHANNEL_ERROR','TIMED_OUT','CLOSED'].includes(s)&&!done){done=true;reject(new Error('Could not connect to the live room. Please retry.'));}
      });
      window.setTimeout(()=>{if(!done){done=true;reject(new Error('The live room took too long to connect. Please retry.'));}},12000);
    });
    if(role===1){roomStatus('Room is live. Share the invite code and wait for your opponent.');renderWaiting();}
    else{
      roomStatus('Connected. Finding the host…');message('Joining '+NAMES[game]+'…');
      for(let i=0;i<5&&room&&!room.opponentId;i+=1){
        await send('join',{name:room.playerName,game:game});
        await new Promise((resolve)=>window.setTimeout(resolve,900));
      }
      if(room&&!room.opponentId)roomStatus('No host response yet. Check the code and try joining again.');
    }
  }
  function renderWaiting() {
    stage.replaceChildren(el('h3','stage-title','Your arena is ready.'),el('p','stage-message','Send the 12-character invite code to a friend. The match begins when they join.'));
  }
  function render() {
    if(!room||!room.state)return;
    renderVersus();
    if(room.game==='memory'&&memoryLocal){renderMemory();return;}
    stage.replaceChildren();
    const s=room.state;
    if(room.game==='reaction')renderReaction();
    else if(room.game==='tictactoe')renderTicTacToe();
    else if(room.game==='connect4')renderConnect4();
    else if(room.game==='wordblitz')renderWordBlitz();
    else if(room.game==='memory')renderMemory();
  }
  function publish() {
    if(!room||room.role!==1||!room.state)return;
    render();
    send('state',{game:room.game,state:room.state,hostId:room.playerId,hostName:room.playerName,guestId:room.opponentId,guestName:room.opponentName});
  }
  function startHost(guestId,guestName) {
    room.opponentId=guestId;room.opponentName=guestName||'Guest Player';
    room.state=initial(room.game);
    roomStatus('Both players connected. Let the match begin.');
    send('start',{game:room.game,state:room.state,hostId:room.playerId,hostName:room.playerName,guestId:guestId,guestName:room.opponentName});
    if(room.game==='reaction')scheduleReaction();
    else publish();
  }
  function handle(packet) {
    if(!room||!packet||packet.sender===room.playerId)return;
    if(packet.type==='join'&&room.role===1){
      if(packet.game!==room.game){send('reject',{target:packet.sender,message:'This room is for a different game.'});return;}
      if(room.opponentId&&room.opponentId!==packet.sender){send('reject',{target:packet.sender,message:'This room already has two players.'});return;}
      if(!room.opponentId)startHost(packet.sender,packet.name);
      return;
    }
    if(packet.type==='reject'&&room.role===2&&(!packet.target||packet.target===room.playerId)){roomStatus(packet.message||'This room cannot be joined.');return;}
    if(packet.type==='start'&&room.role===2&&packet.game===room.game){
      room.opponentId=packet.hostId;room.opponentName=packet.hostName||'Host';room.state=packet.state;
      roomStatus('Live match · You are Player Two.');render();return;
    }
    if(packet.type==='state'&&room.role===2&&packet.game===room.game&&packet.hostId===room.opponentId){
      room.opponentName=packet.hostName||room.opponentName;room.state=packet.state;
      roomStatus(room.state.finished?'Match complete.':'Live match · Moves are syncing in real time.');render();return;
    }
    if(packet.type==='action'&&room.role===1&&room.opponentId===packet.sender)apply(packet.sender,packet.action||{});
  }
  function act(action) {
    if(!room||!room.state||room.state.finished)return;
    if(room.role===1)apply(room.playerId,action);
    else send('action',{action:action});
  }
  function playerFor(sender) {
    if(sender===room.playerId)return 1;
    if(sender===room.opponentId)return 2;
    return 0;
  }
  function findLine(board,size,needed) {
    const dirs=[[0,1],[1,0],[1,1],[1,-1]];
    for(let i=0;i<board.length;i+=1){
      const p=board[i];if(!p)continue;
      const r=Math.floor(i/size),c=i%size;
      for(const d of dirs){
        let n=1;
        for(let step=1;step<needed;step+=1){
          const y=r+d[0]*step,x=c+d[1]*step;
          if(y<0||y>=size||x<0||x>=size||board[y*size+x]!==p)break;
          n+=1;
        }
        if(n>=needed)return p;
      }
    }
    return 0;
  }
  function finishBoard() {
    const s=room.state;
    s.winner=room.game==='tictactoe'?findLine(s.board,3,3):findLine(s.board,7,4);
    if(s.winner)s.finished=true;
    else if((room.game==='tictactoe'&&s.moves===9)||(room.game==='connect4'&&s.moves===42)){s.draw=true;s.finished=true;}
  }
  function apply(sender,a) {
    if(!room||room.role!==1||!room.state||room.state.finished)return;
    const p=playerFor(sender);if(!p)return;
    const s=room.state;
    if(room.game==='tictactoe'&&a.kind==='mark'){
      const i=Number(a.index);
      if(!Number.isInteger(i)||i<0||i>8||s.turn!==p||s.board[i])return;
      s.board[i]=p;s.moves+=1;finishBoard();if(!s.finished)s.turn=p===1?2:1;
    }else if(room.game==='connect4'&&a.kind==='drop'){
      const c=Number(a.col);if(!Number.isInteger(c)||c<0||c>6||s.turn!==p)return;
      let target=-1;
      for(let r=5;r>=0;r-=1){const i=r*7+c;if(!s.board[i]){target=i;break;}}
      if(target<0)return;
      s.board[target]=p;s.moves+=1;finishBoard();if(!s.finished)s.turn=p===1?2:1;
    }else if(room.game==='wordblitz'&&a.kind==='guess'){
      const current=WORDS[s.index];if(!current)return;
      if(String(a.answer||'').trim().toLowerCase()===current.answer){
        s.scores[p-1]+=1;s.index+=1;s.notice='Correct! Player '+p+' takes the point.';
        if(s.index>=WORDS.length){s.finished=true;s.winner=s.scores[0]===s.scores[1]?0:(s.scores[0]>s.scores[1]?1:2);}
      }else s.notice='Not that one — keep decoding.';
    }else if(room.game==='memory'&&a.kind==='memory-finish'){
      if(s.results[p-1])return;
      s.results[p-1]={ms:Math.max(0,Math.min(600000,Number(a.ms)||0)),moves:Math.max(1,Math.min(999,Number(a.moves)||1))};
      if(s.results[0]&&s.results[1]){
        s.finished=true;const x=s.results[0],y=s.results[1];
        s.winner=x.ms===y.ms?(x.moves===y.moves?0:(x.moves<y.moves?1:2)):(x.ms<y.ms?1:2);
      }
    }else if(room.game==='reaction'&&(a.kind==='reaction'||a.kind==='false-start')){
      applyReaction(p,a);return;
    }else return;
    publish();
  }
  function applyReaction(p,a) {
    const s=room.state;
    if(s.phase!=='waiting'||s.finished||s.results[p-1]!==null)return;
    s.results[p-1]=(a.kind==='false-start'||Date.now()<s.cueAt-20)?-1:Math.max(0,Math.min(2500,Number(a.ms)||0));
    publish();
    if(s.results[0]!==null&&s.results[1]!==null)finishReaction();
  }
  function finishReaction() {
    if(!room||room.role!==1||room.game!=='reaction'||!room.state||room.state.finished)return;
    if(reactionEndTimer!==null)window.clearTimeout(reactionEndTimer);
    reactionEndTimer=null;
    const s=room.state,a=s.results[0],b=s.results[1];
    let winner=0;
    if(a===-1)winner=2;else if(b===-1)winner=1;else if(a===null&&b!==null)winner=2;else if(b===null&&a!==null)winner=1;else if(a!==null&&b!==null&&a!==b)winner=a<b?1:2;
    if(winner)s.wins[winner-1]+=1;
    s.roundWinners.push(winner);
    if(s.round>=s.rounds){
      s.finished=true;s.phase='finished';s.winner=s.wins[0]===s.wins[1]?0:(s.wins[0]>s.wins[1]?1:2);publish();
    }else{
      s.round+=1;s.results=[null,null];s.cueAt=Date.now()+1800+Math.floor(Math.random()*1300);s.cue=CUES[Math.floor(Math.random()*CUES.length)];
      publish();armCue();
      reactionEndTimer=window.setTimeout(finishReaction,Math.max(0,s.cueAt-Date.now())+2600);
    }
  }
  function scheduleReaction() {
    if(!room||room.role!==1||room.game!=='reaction'||!room.state||room.state.finished)return;
    const s=room.state;s.phase='waiting';s.results=[null,null];s.cueAt=Date.now()+1800+Math.floor(Math.random()*1500);s.cue=CUES[Math.floor(Math.random()*CUES.length)];
    publish();armCue();
    if(reactionEndTimer!==null)window.clearTimeout(reactionEndTimer);
    reactionEndTimer=window.setTimeout(finishReaction,Math.max(0,s.cueAt-Date.now())+2600);
  }
  function armCue() {
    if(!room||room.game!=='reaction'||!room.state||room.state.finished||room.state.phase!=='waiting'||!room.state.cueAt)return;
    const s=room.state;if(armedRound===s.round)return;armedRound=s.round;
    if(reactionTimer!==null)window.clearTimeout(reactionTimer);
    reactionActive=false;const round=s.round;
    reactionTimer=window.setTimeout(()=>{
      if(!room||!room.state||room.state.round!==round||room.state.finished)return;
      reactionActive=true;reactionStartedAt=performance.now()-Math.max(0,Date.now()-s.cueAt);renderReactionCue();
    },Math.max(0,s.cueAt-Date.now()));
    renderReactionCue();
  }
  function renderReactionCue() {
    const cue=stage.querySelector('.reaction-cue'),target=stage.querySelector('.reaction-target');
    if(!cue||!room||!room.state)return;
    cue.textContent=room.state.cue||'READY';cue.classList.toggle('live',reactionActive);
    if(target){target.disabled=room.state.finished||!room.state.cueAt||room.state.results[localIndex()]!==null;target.textContent=reactionActive?'TAP NOW':'WAIT FOR THE SIGNAL';}
    const note=stage.querySelector('.reaction-local-status');
    if(note)note.textContent=room.state.finished?'Final scores are in.':(room.state.results[localIndex()]!==null?'Locked in. Waiting for your rival…':(reactionActive?'GO! Hit the button.':'Watch the cue. A false start gives away the round.'));
  }
  function renderReaction() {
    const s=room.state,wrap=el('div','reaction-stage');
    wrap.append(el('div','reaction-round',s.finished?'FINAL · FIVE ROUNDS':'ROUND '+s.round+' OF '+s.rounds));
    wrap.append(el('div','reaction-cue',s.cue||'READY'));
    const score=el('div','stage-score');score.append(el('span','', 'YOU '+s.wins[localIndex()]),el('span','', 'RIVAL '+s.wins[1-localIndex()]));wrap.append(score);
    const target=btn('WAIT FOR THE SIGNAL','reaction-target',()=>{
      if(!room||!room.state||room.state.finished||room.state.results[localIndex()]!==null)return;
      if(Date.now()<room.state.cueAt-20){reactionActive=false;act({kind:'false-start'});return;}if(!reactionActive){reactionActive=true;reactionStartedAt=performance.now()-Math.max(0,Date.now()-room.state.cueAt);}
      const ms=Math.max(0,Math.round(performance.now()-reactionStartedAt));reactionActive=false;act({kind:'reaction',ms:ms});
    });
    wrap.append(target,el('p','stage-message reaction-local-status','')); 
    if(s.finished)wrap.append(el('h3','stage-title',s.winner?(s.winner===localIndex()+1?'Victory. You own the reflex crown.':'Your rival takes the crown.'):'Dead heat. Perfectly matched.'));
    stage.append(wrap);if(!s.finished)armCue();renderReactionCue();
  }
  function renderTicTacToe() {
    const s=room.state,wrap=el('div','');
    wrap.append(el('h3','stage-title',s.finished?(s.winner?'Player '+s.winner+' wins!':'A perfect draw.'):'Make your move'));
    wrap.append(el('p','stage-message',s.finished?'That was a close match.':'Player '+s.turn+' to move · You are Player '+(localIndex()+1)+'.'));
    const board=el('div','board ttt-board');
    s.board.forEach((v,i)=>{
      const cell=btn(v===1?'×':v===2?'○':'','ttt-cell'+(v===2?' mark-two':''),()=>{if(localIndex()+1===s.turn)act({kind:'mark',index:i});});
      cell.disabled=Boolean(v)||s.finished||localIndex()+1!==s.turn;board.append(cell);
    });
    wrap.append(board);stage.append(wrap);
  }
  function renderConnect4() {
    const s=room.state,wrap=el('div','');
    wrap.append(el('h3','stage-title',s.finished?(s.winner?'Player '+s.winner+' connects four!':'The board is full. Draw!'):'Drop a disc'));
    wrap.append(el('p','stage-message',s.finished?'That was a close match.':'Player '+s.turn+' to move · Choose a column.'));
    const board=el('div','board connect-board');
    s.board.forEach((v,i)=>{
      const col=i%7;
      const cell=btn('','connect-cell'+(v?' piece-'+v:''),()=>{if(localIndex()+1===s.turn)act({kind:'drop',col:col});});
      cell.disabled=Boolean(v)||s.finished||localIndex()!==s.turn;
      cell.setAttribute('aria-label','Row '+(Math.floor(i/7)+1)+', column '+(col+1)+(v?', player '+v:', empty'));
      board.append(cell);
    });
    wrap.append(board);stage.append(wrap);
  }
  function renderWordBlitz() {
    const s=room.state,current=WORDS[s.index],wrap=el('div','word-card');
    wrap.append(el('h3','stage-title',s.finished?(s.winner?'Player '+s.winner+' wins the word race!':'A word-perfect draw!'):'Decode before your rival.'));
    const score=el('div','stage-score');score.append(el('span','', 'YOU '+s.scores[localIndex()]),el('span','', 'RIVAL '+s.scores[1-localIndex()]));wrap.append(score);
    if(current&&!s.finished){
      wrap.append(el('div','word-scramble',current.scramble),el('p','word-clue','CLUE · '+current.clue));
      const form=el('form','word-form'),input=el('input','word-input');input.type='text';input.maxLength=24;input.autocomplete='off';input.placeholder='Your answer';input.setAttribute('aria-label','Your answer');
      const submit=btn('GUESS','word-submit',()=>{});submit.type='submit';
      form.addEventListener('submit',(event)=>{event.preventDefault();if(input.value.trim()){act({kind:'guess',answer:input.value});input.value='';input.focus();}});
      form.append(input,submit);wrap.append(form);
    }
    wrap.append(el('p','stage-message',s.notice||'First correct answer takes the point.'));stage.append(wrap);
  }
  function shuffledDeck() {
    const deck=['✦','✦','◆','◆','☾','☾','★','★','♛','♛','✧','✧','●','●','⬟','⬟'];
    for(let i=deck.length-1;i>0;i-=1){const j=Math.floor(Math.random()*(i+1));[deck[i],deck[j]]=[deck[j],deck[i]];}
    return {deck:deck,open:[],matched:new Set(),moves:0,startedAt:performance.now(),complete:false};
  }
  function renderMemory() {
    if(!memoryLocal)memoryLocal=shuffledDeck();
    const s=room.state,wrap=el('div','word-card');
    wrap.append(el('h3','stage-title',s.finished?'Memory race complete.':'Clear your deck as fast as you can.'));
    const own=s.results[localIndex()],rival=s.results[1-localIndex()],score=el('div','stage-score');
    score.append(el('span','', 'YOU '+(own?own.moves+' MOVES':memoryLocal.moves+' MOVES')),el('span','', 'RIVAL '+(rival?rival.moves+' MOVES':'PLAYING')));
    const grid=el('div','memory-grid');
    memoryLocal.deck.forEach((v,i)=>{
      const visible=memoryLocal.open.includes(i)||memoryLocal.matched.has(i);
      const card=btn(visible?v:'?','memory-card'+(visible?' open':'')+(memoryLocal.matched.has(i)?' matched':''),()=>flipMemory(i));
      card.disabled=memoryLocal.complete||memoryLocal.matched.has(i)||memoryLocal.open.includes(i)||memoryLocal.open.length===2||s.finished;
      card.setAttribute('aria-label',visible?'Memory card '+v:'Hidden memory card');grid.append(card);
    });
    wrap.append(score,grid,el('p','stage-message',memoryLocal.complete?'Deck cleared. Waiting for your opponent…':'Find all 8 matching pairs. Your opponent has a separate deck.'));
    if(s.finished)wrap.append(el('h3','stage-title',s.winner===0?'It is a tie!':(s.winner===localIndex()+1?'You won the memory sprint!':'Your rival was faster.')));
    stage.replaceChildren(wrap);
  }
  function flipMemory(i) {
    if(!memoryLocal||memoryLocal.complete||memoryLocal.open.length>=2||memoryLocal.open.includes(i)||memoryLocal.matched.has(i))return;
    memoryLocal.open.push(i);
    if(memoryLocal.open.length===2){
      memoryLocal.moves+=1;const a=memoryLocal.open[0],b=memoryLocal.open[1];
      if(memoryLocal.deck[a]===memoryLocal.deck[b]){
        memoryLocal.matched.add(a);memoryLocal.matched.add(b);memoryLocal.open=[];
        if(memoryLocal.matched.size===memoryLocal.deck.length){
          memoryLocal.complete=true;act({kind:'memory-finish',ms:Math.max(0,Math.round(performance.now()-memoryLocal.startedAt)),moves:memoryLocal.moves});
        }
      }else{
        renderMemory();
        memoryHideTimer=window.setTimeout(()=>{if(!memoryLocal)return;memoryLocal.open=[];memoryHideTimer=null;renderMemory();},720);
        return;
      }
    }
    renderMemory();
  }

  async function createRoom(game) {
    if(!NAMES[game])return;status('');
    try{await openRoom(game,code(),1);}
    catch(error){status(error.message||'Unable to create the room.',true);if(room)await removeRoom();}
  }
  async function joinRoom() {
    const game=$('joinGame').value;
    const roomCode=$('roomCode').value.trim().toUpperCase().replace(/[^A-Z0-9]/g,'');
    if(!NAMES[game]||roomCode.length!==12){status('Enter the full 12-character invite code.',true);return;}
    status('');
    try{await openRoom(game,roomCode,2);}
    catch(error){status(error.message||'Unable to join the room.',true);if(room)await removeRoom();}
  }

  $('joinRoomForm').addEventListener('submit',(event)=>{event.preventDefault();joinRoom();});
  document.querySelectorAll('[data-create-game]').forEach((item)=>item.addEventListener('click',()=>createRoom(item.getAttribute('data-create-game'))));
  $('leaveRoom').addEventListener('click',async()=>{await removeRoom();panel.hidden=true;stage.replaceChildren();status('You left the match. Create another room whenever you are ready.');});
  $('copyRoomCode').addEventListener('click',async()=>{
    if(!room)return;
    try{await navigator.clipboard.writeText(room.code);roomStatus('Invite code copied. Send it to your friend.');}
    catch(error){roomStatus('Your invite code is '+room.code+' — copy it from the room header.');}
  });
  $('roomCode').addEventListener('input',(event)=>{event.target.value=event.target.value.toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,12);});
  window.addEventListener('beforeunload',()=>{clearTimers();if(room&&room.channel&&client)client.removeChannel(room.channel);});
  message('Pick a game and create a room. Your opponent can join from another device with the invite code.');
  status('');
})();
