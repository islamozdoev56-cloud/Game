const Phaser = window.Phaser;
if (!Phaser) throw new Error('Phaser global was not loaded');

const W=480,H=800,SAVE='echo-last-light-save';
class Menu extends Phaser.Scene{
  constructor(){super('menu')}
  create(){
    this.add.rectangle(W/2,H/2,W,H,0x090d20);
    for(let i=0;i<45;i++)this.add.circle(Phaser.Math.Between(10,W-10),Phaser.Math.Between(10,H-10),Phaser.Math.Between(1,3),0x9abfff,.35);
    this.add.circle(W/2,220,112,0x25356b).setStrokeStyle(3,0x829be0);
    this.add.text(W/2,205,'☾',{fontSize:100,color:'#dceaff'}).setOrigin(.5);
    this.add.text(W/2,370,'ЭХО ПОСЛЕДНЕГО\nСВЕТА',{fontFamily:'Georgia',fontSize:34,color:'#f0eaff',align:'center',stroke:'#5b38a1',strokeThickness:3}).setOrigin(.5);
    this.add.text(W/2,470,'ВЕЛИКАЯ НОЧЬ ЗАБРАЛА СОЛНЦЕ.\nТЕБЕ ПРЕДСТОИТ НАЙТИ ПРАВДУ.',{fontSize:13,color:'#aabbd8',align:'center',lineSpacing:8}).setOrigin(.5);
    let saved=false;
    try{const data=JSON.parse(localStorage.getItem(SAVE)||'null');saved=!!(data&&data.version===1)}catch{}
    if(saved){
      const cont=this.add.text(W/2,570,'ПРОДОЛЖИТЬ',{fontSize:18,color:'#fff',backgroundColor:'#5937a0',padding:15}).setOrigin(.5).setInteractive();
      cont.on('pointerdown',()=>{let target='game';try{const d=JSON.parse(localStorage.getItem(SAVE)||'null');if(d?.currentRegion==='ashen_reach'&&d?.bossDefeated)target='ashen'}catch{}this.scene.start(target)});
    }
    const b=this.add.text(W/2,saved?650:600,saved?'НОВАЯ ИГРА':'НАЧАТЬ ПУТЕШЕСТВИЕ',{fontSize:18,color:'#fff',backgroundColor:'#5937a0',padding:16}).setOrigin(.5).setInteractive();
    b.on('pointerdown',()=>{localStorage.removeItem(SAVE);this.scene.start('intro')});
    const iso=this.add.text(W/2,710,'ИЗОМЕТРИЧЕСКИЙ ПРОТОТИП',{fontSize:13,color:'#d8eaff',backgroundColor:'#243653',padding:{x:12,y:9}}).setOrigin(.5).setInteractive();
    iso.on('pointerdown',()=>this.scene.start('iso'));
  }
}
class Intro extends Phaser.Scene{
  constructor(){super('intro')}
  create(){
    this.cameras.main.setBackgroundColor('#090d20');
    this.add.text(W/2,220,'ПРОЛОГ · ЗАБЫТОЕ КОРОЛЕВСТВО',{fontSize:16,color:'#b99aff'}).setOrigin(.5);
    this.add.text(W/2,390,'Семьдесят лет назад солнце исчезло.\nКоролевства пали, а люди стали забывать,\nкаким был настоящий рассвет.\n\nТы — обычный путник, нашедший осколок\nдревнего света среди руин. Он хранит\nчужие воспоминания… и зовёт на север.',{fontSize:18,color:'#e4e9f6',align:'center',lineSpacing:12,wordWrap:{width:390}}).setOrigin(.5);
    const b=this.add.text(W/2,650,'ВПЕРЁД',{fontSize:20,color:'#fff',backgroundColor:'#5937a0',padding:16}).setOrigin(.5).setInteractive();
    b.on('pointerdown',()=>this.scene.start('game'));
  }
}
class Game extends Phaser.Scene{
  constructor(){super('game')}
  create(){
    this.cameras.main.setBackgroundColor('#10182b');
    this.physics.world.setBounds(0,0,1440,1920);this.cameras.main.setBounds(0,0,1440,1920);
    this.add.rectangle(720,960,1440,1920,0x182b2a);
    for(let y=70;y<1920;y+=96)this.add.rectangle(720+Math.sin(y/180)*28,y,260,90,0x344044).setStrokeStyle(2,0x59645b,.5);
    for(let i=0;i<260;i++){let x=Phaser.Math.Between(20,1420),y=Phaser.Math.Between(20,1900);this.add.ellipse(x,y,Phaser.Math.Between(8,24),Phaser.Math.Between(6,17),i%3?0x34443d:0x4b5148).setAngle(Phaser.Math.Between(0,90))}
    this.obstacles=this.physics.add.staticGroup();
    this.buildRuins();
    this.buildNaturalWorld();
    [[90,180],[160,410],[820,260],[870,590],[110,800],[835,960],[160,1110],[790,1160]].forEach(([x,y])=>{let o=this.add.rectangle(x,y,38,42,0x57412f);this.physics.add.existing(o,true);this.obstacles.add(o);this.add.circle(x,y-24,36,0x174638).setStrokeStyle(3,0x2d7656)});
    this.player=this.actor(480,170,0x273b74,0x8ddcff,'hero');this.lastSafePlayer={x:this.player.x,y:this.player.y};this.cameras.main.startFollow(this.player,true,.08,.08);
    this.enemies=this.physics.add.group();
    [[390,430,'stalker'],[570,570,'brute'],[450,760,'wraith'],[620,900,'hexer'],[420,1030,'brute']].forEach(([x,y,type],i)=>this.spawn(x,y,i===4?55:30,false,type));
    this.boss=this.spawn(720,1810,240,true,'boss');this.boss.bossPhase=1;this.bossAshCD=6200;this.ashWave=null;
    // Expanded outer grounds: two optional exploration routes beyond the old clearing.
    [[1080,330,'stalker'],[1240,520,'wraith'],[1080,880,'brute'],[1260,1120,'hexer'],[1080,1450,'wraith'],[420,1510,'stalker'],[900,1580,'brute']].forEach(([x,y,type],i)=>this.spawn(x,y,i===2?65:42,false,type));
    // Elite ambusher on the far eastern trail: its charge is telegraphed and dodgeable.
    this.shadowHunter=this.shadowHunterDefeated?null:this.spawn(1300,1515,82,false,'shadow');if(this.shadowHunter)this.shadowHunter.isShadowHunter=true;
    // Landmarks and natural cover make the added territory readable rather than empty.
    [[1080,250],[1260,720],[1080,1260],[900,1460],[300,1450],[180,1550],[1320,1650]].forEach(([x,y],i)=>{
      const ruin=this.add.rectangle(x,y,54,46,i%2?0x51483c:0x465044).setStrokeStyle(2,0x85785e).setDepth(3);
      this.physics.add.existing(ruin,true);this.obstacles.add(ruin);
      this.add.ellipse(x,y-30,66,34,0x263e34,.8).setDepth(2);
    });
    this.add.text(1110,180,'ВОСТОЧНЫЕ РУИНЫ',{fontSize:15,color:'#c9d8bd',backgroundColor:'#17251f',padding:7}).setDepth(8);
    this.add.text(1110,1370,'ЗАРОСШИЙ ТРАКТ',{fontSize:15,color:'#c9d8bd',backgroundColor:'#17251f',padding:7}).setDepth(8);
    // Optional eastern branch: a ruined watch-crypt guarded by an elite sentinel.
    this.guardian=this.spawn(805,690,95,false,'brute');this.guardian.optionalGuardian=true;
    this.add.ellipse(805,770,250,210,0x26302d,.9).setStrokeStyle(3,0x6d6654,.65).setDepth(-1);
    this.add.rectangle(805,650,190,18,0x51483c).setStrokeStyle(2,0x9a8b68);this.add.rectangle(710,760,18,210,0x51483c).setStrokeStyle(2,0x9a8b68);this.add.rectangle(900,760,18,210,0x51483c).setStrokeStyle(2,0x9a8b68);
    [[735,690],[875,690],[735,835],[875,835]].forEach(([x,y])=>{this.add.rectangle(x,y,20,48,0x5b5144).setStrokeStyle(2,0x9a8b68);this.add.circle(x,y-27,14,0x8e7958,.35)});
    this.reliquary=this.add.container(805,790,[this.add.rectangle(0,8,58,34,0x514b63).setStrokeStyle(3,0xa6a0c4),this.add.rectangle(0,-12,64,13,0x71658b).setStrokeStyle(2,0xc8b7ef),this.add.star(0,-5,5,4,11,0x9eeaff)]).setDepth(6).setSize(76,60).setInteractive(new Phaser.Geom.Rectangle(-38,-30,76,60),Phaser.Geom.Rectangle.Contains);
    this.reliquary.on('pointerdown',()=>this.openReliquary());
    if(this.reliquaryOpened){this.reliquary.list[2].setVisible(false);this.reliquary.list[0].setFillStyle(0x34313e)}
    this.reliquaryPrompt=this.add.text(805,735,'',{fontSize:12,color:'#d9f7ff',backgroundColor:'#172333',padding:5}).setOrigin(.5).setDepth(40);
    // Concealed lower-west passage: three runes must be awakened in order.
    this.puzzleRunes=[[145,900,'СТРАЖ','◉'],[270,900,'ИСТОК','✧'],[395,900,'КОРОНА','♛']].map(([x,y,label,glyph],i)=>{
      const base=this.add.container(x,y,[this.add.ellipse(0,15,62,20,0x080d16,.65),this.add.rectangle(0,0,38,48,0x3e4650).setStrokeStyle(3,0x7d8992),this.add.circle(0,-4,14,0x172b37).setStrokeStyle(2,0x799aa4),this.add.text(0,-5,glyph,{fontSize:20,color:'#c6e8ed'}).setOrigin(.5)]).setDepth(5);
      const caption=this.add.text(x,y+38,label,{fontSize:10,color:'#c9d4db',backgroundColor:'#17202b',padding:3}).setOrigin(.5).setDepth(7);
      return {x,y,label,base,caption,index:i};
    });
    this.add.text(270,825,'НАДПИСЬ: «Страж первым. Исток вторым. Корона последней».',{fontSize:11,color:'#d8cba7',backgroundColor:'#211e27',padding:5,wordWrap:{width:260},align:'center'}).setOrigin(.5).setDepth(5);
    this.secretDoor=this.add.rectangle(270,1025,410,26,0x4b3b58).setStrokeStyle(3,0xb09bc8).setDepth(6);this.physics.add.existing(this.secretDoor,true);this.obstacles.add(this.secretDoor);
    this.add.rectangle(270,1085,170,130,0x1b2b35,.8).setStrokeStyle(3,0x536d78,.8).setDepth(-1);
    this.vaultChest=this.add.container(270,1120,[this.add.rectangle(0,7,48,30,0x60462f).setStrokeStyle(2,0xd1a65f),this.add.rectangle(0,-8,52,13,0x987044).setStrokeStyle(2,0xe5c17e),this.add.circle(0,5,4,0xffdf83)]).setDepth(7).setSize(64,54).setInteractive(new Phaser.Geom.Rectangle(-32,-27,64,54),Phaser.Geom.Rectangle.Contains);
    this.vaultChest.on('pointerdown',()=>this.openVault());
    this.vaultPrompt=this.add.text(270,1078,'',{fontSize:12,color:'#ffe8ad',backgroundColor:'#211b14',padding:5}).setOrigin(.5).setDepth(40);
    this.bossAttackCD=4200;this.bossTelegraph=null;this.enemyProjectiles=this.physics.add.group();this.enemyProjectileCD=0;this.mageCast=null;
    // Container actors use distance-based contact handling; avoid Arcade Collider parent-chain errors.
    this.coins=0;this.hp=100;this.collectedShards=[];this.npcTruthKnown=false;this.shadowHunterDefeated=false;this.hunterEchoFound=false;this.hunterEchoNearby=false;this.bossIntroSeen=false;this.npcNearby=false;this.cacheOpened=false;this.cacheNearby=false;this.guardianDefeated=false;this.bossDefeated=false;this.currentRegion='first';this.reliquaryOpened=false;this.reliquaryNearby=false;this.puzzleStep=0;this.vaultOpened=false;this.runeNearby=-1;this.level=1;this.xp=0;this.attackPower=28;this.kills=0;this.weaponIndex=0;this.armorIndex=0;this.weaponOwned=[0];this.armorOwned=[0];this.questClaimed=false;this.shardRewardClaimed=false;this.skillCD=0;this.attackCD=0;this.comboStep=0;this.comboTimer=0;this.lastMove={x:0,y:1};this.invuln=0;this.dashCD=0;this.noticeTime=0;this.ended=false;this.combatImpactCount=0;this.dashAfterimageCount=0;this.meleeTelegraphCount=0;
    try{const s=JSON.parse(localStorage.getItem(SAVE)||'null');if(s&&s.version===1){this.hp=Phaser.Math.Clamp(Number(s.hp)||100,1,100);this.coins=Math.max(0,Math.floor(Number(s.coins)||0));this.collectedShards=Array.isArray(s.collectedShards)?s.collectedShards.filter(n=>Number.isInteger(n)&&n>=0&&n<4):[];this.level=Math.max(1,Math.floor(Number(s.level)||1));this.xp=Math.max(0,Math.floor(Number(s.xp)||0));this.attackPower=Math.max(28,Math.floor(Number(s.attackPower)||28));this.kills=Math.max(0,Math.floor(Number(s.kills)||0));this.weaponIndex=Phaser.Math.Clamp(Math.floor(Number(s.weaponIndex)||0),0,2);this.armorIndex=Phaser.Math.Clamp(Math.floor(Number(s.armorIndex)||0),0,2);this.weaponOwned=Array.isArray(s.weaponOwned)?[0,1,2].filter(n=>s.weaponOwned.includes(n)):[0];this.armorOwned=Array.isArray(s.armorOwned)?[0,1,2].filter(n=>s.armorOwned.includes(n)):[0];if(!this.weaponOwned.includes(this.weaponIndex))this.weaponIndex=0;if(!this.armorOwned.includes(this.armorIndex))this.armorIndex=0;this.questClaimed=!!s.questClaimed;this.shardRewardClaimed=!!s.shardRewardClaimed;this.npcTruthKnown=!!s.npcTruthKnown;this.shadowHunterDefeated=!!s.shadowHunterDefeated;this.hunterEchoFound=!!s.hunterEchoFound;this.bossIntroSeen=!!s.bossIntroSeen;this.cacheOpened=!!s.cacheOpened;this.guardianDefeated=!!s.guardianDefeated;this.reliquaryOpened=!!s.reliquaryOpened;this.puzzleStep=Phaser.Math.Clamp(Math.floor(Number(s.puzzleStep)||0),0,3);this.vaultOpened=!!s.vaultOpened;this.bossDefeated=!!s.bossDefeated;this.currentRegion=s.currentRegion==='ashen_reach'?'ashen_reach':'first';this.playerX=Phaser.Math.Clamp(Number(s.playerX)||480,30,1410);this.playerY=Phaser.Math.Clamp(Number(s.playerY)||170,30,1890)}}catch{localStorage.removeItem(SAVE)}
     if(Number.isFinite(this.playerX)&&Number.isFinite(this.playerY)){this.player.setPosition(this.playerX,this.playerY);this.player.body.reset(this.playerX,this.playerY);this.player.body.setVelocity(0,0);this.dashingUntil=0;this.move={x:0,y:0,lengthSq:()=>0}}if(this.shadowHunterDefeated&&this.shadowHunter?.active){this.shadowHunter.destroy();this.shadowHunter=null}this.hunterEcho=this.add.container(1300,1645,[this.add.circle(0,0,27,0x163d50,.9).setStrokeStyle(3,0x8beaff),this.add.star(0,0,6,8,19,0x9eeaff),this.add.circle(0,0,34,0x8beaff,.12)]).setDepth(8);this.hunterEchoPrompt=this.add.text(1300,1600,'',{fontSize:12,color:'#d9f7ff',backgroundColor:'#172333',padding:5}).setOrigin(.5).setDepth(40);if(this.hunterEchoFound){this.hunterEcho.setVisible(false)}if(this.guardianDefeated&&this.guardian?.active)this.guardian.destroy();if(this.bossDefeated&&this.boss?.active)this.boss.destroy();this.northernGateNearby=false;if(this.bossDefeated){this.northernGate=this.add.container(720,1680,[this.add.circle(0,0,45,0x6bbbe8,.18).setStrokeStyle(4,0xb7e8ff),this.add.star(0,0,6,12,25,0xc6f4ff)]).setDepth(10);this.add.text(720,1610,'ПОРТАЛ · СЕВЕРНЫЙ ПУТЬ',{fontSize:13,color:'#d9efff',backgroundColor:'#182638',padding:6}).setOrigin(.5).setDepth(12)}if(this.puzzleStep===3||this.vaultOpened){this.secretDoor.destroy();this.obstacles.remove(this.secretDoor)}if(this.vaultOpened){this.vaultChest.list[1].setFillStyle(0x45352b);this.vaultChest.list[2].setVisible(false)}this.puzzleRunes.forEach((r,i)=>{if(i<this.puzzleStep){r.base.list[1].setFillStyle(0x356b63);r.base.list[2].setFillStyle(0x8be6c5);r.base.list[3].setColor('#e1fff0')}});if(this.reliquaryOpened){this.reliquary.list[2].setVisible(false);this.reliquary.list[0].setFillStyle(0x34313e)}
    this.shards=[];
    [[340,500],[700,720],[300,980],[670,1130]].forEach(([x,y],id)=>{if(this.collectedShards.includes(id))return;let s=this.add.star(x,y,4,7,14,0x70eaff).setStrokeStyle(2,0xd7fbff);s.shardId=id;this.shards.push(s)});
    this.npc=this.actor(620,300,0x6a4b83,0xf2c7ff,'npc'); // Proximity is handled in update; no Arcade collider is needed for a talk-only NPC.
    // Optional side-path cache: a small reward for exploring away from the main route.
    this.cache=this.add.container(235,690,[this.add.rectangle(0,7,38,25,0x704526).setStrokeStyle(2,0xd5a45e),this.add.rectangle(0,-8,40,13,0x9a6a37).setStrokeStyle(2,0xe6bd78),this.add.circle(0,5,3,0xf5d36c)]).setDepth(5).setSize(54,44).setInteractive(new Phaser.Geom.Rectangle(-27,-22,54,44),Phaser.Geom.Rectangle.Contains);
    this.cache.on('pointerdown',()=>this.openCache());
    this.cachePrompt=this.add.text(235,650,'',{fontSize:12,color:'#ffe6a5',backgroundColor:'#241a13',padding:5}).setOrigin(.5).setDepth(40);if(this.cacheOpened){this.cache.list[1].setFillStyle(0x45352b);this.cache.list[2].setVisible(false)}
    this.npcTalkKey=this.input.keyboard.addKey('E');this.interactPressed=false;this.input.keyboard.on('keydown-E',()=>{this.interactPressed=true});
    // Dedicated touch interaction button for NPCs, runes, and treasure on phones.
    this.interactButton=this.add.container(W-70,H-255).setScrollFactor(0).setDepth(22);
    const interactCircle=this.add.circle(0,0,29,0x80622c,.96).setStrokeStyle(3,0xffdf9a).setInteractive();
    this.interactButton.add([interactCircle,this.add.text(0,0,'✋',{fontSize:23,color:'#fff3d4'}).setOrigin(.5),this.add.text(0,39,'ДЕЙСТВИЕ',{fontSize:8,color:'#fff0c8',backgroundColor:'#34291c',padding:2}).setOrigin(.5)]);
    interactCircle.on('pointerdown',()=>{this.interactPressed=true});

    this.joy={active:false,id:null,x:0,y:0};
    this.jb=this.add.circle(78,H-92,48,0x10182c,.65).setStrokeStyle(2,0xb6d5ef,.7).setScrollFactor(0).setDepth(20);
    this.jk=this.add.circle(78,H-92,21,0x91b6d6,.8).setScrollFactor(0).setDepth(21);
    this.add.circle(W-70,H-88,39,0x5831a5,.9).setStrokeStyle(3,0xd9b7ff).setScrollFactor(0).setDepth(20);
    this.add.text(W-70,H-88,'⚔',{fontSize:29}).setOrigin(.5).setScrollFactor(0).setDepth(22);
    this.add.circle(W-155,H-55,25,0x235a8d,.9).setStrokeStyle(2,0x8edfff).setScrollFactor(0).setDepth(20);
    this.add.text(W-155,H-55,'➤',{fontSize:20}).setOrigin(.5).setScrollFactor(0).setDepth(22);
    this.add.circle(W-245,H-55,25,0x6a3b85,.92).setStrokeStyle(2,0xe0baff).setScrollFactor(0).setDepth(20);
    this.add.text(W-245,H-55,'✧',{fontSize:23}).setOrigin(.5).setScrollFactor(0).setDepth(22);
    this.input.addPointer(3);
    this.bindChapterOneMultiTouch();
    this.keys=this.input.keyboard.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT,SPACE,ESC');
    this.hud=this.add.text(14,12,'',{fontSize:14,color:'#fff',stroke:'#07101e',strokeThickness:4, lineSpacing:3, wordWrap:{width:245}}).setScrollFactor(0).setDepth(30);
    this.notice=this.add.text(W/2,H-160,'',{fontSize:14,color:'#fff2bf',align:'center',wordWrap:{width:360},stroke:'#151022',strokeThickness:4}).setScrollFactor(0).setOrigin(.5).setDepth(30);
    this.bossLabel=this.add.text(W/2,65,'СТРАЖ ПЕПЛА',{fontSize:15,color:'#f4d8ff'}).setOrigin(.5).setScrollFactor(0).setDepth(30).setVisible(false);
    // Mobile browsers may suspend or close a tab before the next 5-second autosave.
    // Flush progress when the page is backgrounded or the browser starts navigating away.
    this.flushProgress=()=>{if(this.player?.active&&!this.ended)this.save()};
    this.onVisibilityChange=()=>{if(document.visibilityState==='hidden')this.flushProgress()};
    window.addEventListener('pagehide',this.flushProgress);
    document.addEventListener('visibilitychange',this.onVisibilityChange);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN,()=>{
      window.removeEventListener('pagehide',this.flushProgress);
      document.removeEventListener('visibilitychange',this.onVisibilityChange);
    });
    this.autosaveCD=0;this.hudUpdate();this.hint('Найди осколки света и доберись до Стража Пепла.');
    this.input.keyboard.on('keydown-SPACE',()=>this.attack());
    this.pausedGame=false;this.pauseUi=null;this.input.keyboard.on('keydown-ESC',()=>this.pausedGame?this.resumeGame():this.pauseGame());
    this.add.text(W-170,18,'КАРТА',{fontSize:13,color:'#fff',backgroundColor:'#26334f',padding:9}).setOrigin(1,0).setScrollFactor(0).setDepth(40).setInteractive().on('pointerdown',()=>this.toggleMap());
    this.add.text(W-92,18,'🎒',{fontSize:22,color:'#fff',backgroundColor:'#26334f',padding:8}).setOrigin(1,0).setScrollFactor(0).setDepth(40).setInteractive().on('pointerdown',()=>this.toggleInventory());
    this.add.text(W-18,18,'Ⅱ',{fontSize:22,color:'#fff',backgroundColor:'#26334f',padding:8}).setOrigin(1,0).setScrollFactor(0).setDepth(40).setInteractive().on('pointerdown',()=>this.pausedGame?this.resumeGame():this.pauseGame());
    this.add.text(W-18,66,'ЗАДАНИЯ',{fontSize:12,color:'#fff',backgroundColor:'#26334f',padding:8}).setOrigin(1,0).setScrollFactor(0).setDepth(40).setInteractive().on('pointerdown',()=>this.toggleQuests());
    
  }
  buildNaturalWorld(){
    // Procedural ground dressing inspired by the Java prototype, kept lightweight for phones.
    const rng=new Phaser.Math.RandomDataGenerator(['echo-forest-2027']);
    for(let i=0;i<230;i++){
      const x=rng.between(28,1410),y=rng.between(28,1880);
      // Keep the central route, puzzles, NPC, treasure and boss arena readable.
      const protectedSpots=[[480,170,170],[620,300,95],[235,690,95],[805,790,145],[270,1120,150],[720,1810,190]];
      if(protectedSpots.some(([px,py,r])=>Phaser.Math.Distance.Between(x,y,px,py)<r))continue;
      const color=i%5===0?0x71806a:i%3===0?0x596b58:0x34483e;
      const fleck=this.add.ellipse(x,y,rng.between(5,13),rng.between(3,8),color,rng.real(.22,.48)).setAngle(rng.between(0,180)).setDepth(0);
    }
    this.naturalTrees=this.physics.add.staticGroup();
    const clusters=[[105,250],[1280,260],[1180,690],[1300,980],[1120,1320],[1260,1580],[170,1450],[330,1640],[980,1740]];
    clusters.forEach(([cx,cy],ci)=>{
      const count=ci%3===0?5:4;
      for(let n=0;n<count;n++){
        const x=Phaser.Math.Clamp(cx+rng.between(-95,95),45,1395);
        const y=Phaser.Math.Clamp(cy+rng.between(-75,75),45,1855);
        const safe=[[480,170,150],[620,300,100],[235,690,105],[805,790,155],[270,1120,155],[720,1810,210]];
        if(safe.some(([px,py,r])=>Phaser.Math.Distance.Between(x,y,px,py)<r))continue;
        if(this.naturalTrees.getChildren().some(t=>Phaser.Math.Distance.Between(x,y,t.x,t.y)<74))continue;
        const shadow=this.add.ellipse(x,y+17,48,17,0x050914,.45).setDepth(2);
        const trunk=this.add.rectangle(x,y+4,15,28,0x49352f).setStrokeStyle(2,0x2b2527).setDepth(3);
        const crown=this.add.container(x,y-22,[
          this.add.ellipse(0,4,62,48,ci%2?0x254d3b:0x31543d).setStrokeStyle(2,0x527451,.9),
          this.add.ellipse(-10,-5,37,29,0x416d4a,.95),
          this.add.ellipse(9,8,31,25,0x1e4437,.95),
          this.add.ellipse(-12,-13,15,8,0x78966a,.55)
        ]).setDepth(5);
        const body=this.add.rectangle(x,y+10,25,23,0xffffff,0).setDepth(4);
        this.physics.add.existing(body,true);this.naturalTrees.add(body);
        body.treeParts={shadow,trunk,crown};body.setSize(25,23);
      }
    });
    // Ambient drifting lights echo the Java prototype's particles without allocating per frame.
    this.ambientLights=[];
    for(let i=0;i<34;i++){
      const mote=this.add.circle(rng.between(35,1405),rng.between(40,1880),rng.between(1,3),0xd9f4c1,rng.real(.2,.62)).setDepth(8);
      this.ambientLights.push({sprite:mote,phase:rng.real(0,Math.PI*2),speed:rng.real(.25,.8),originY:mote.y});
    }
    // Natural tree trunks are resolved by the same safe manual contact pass as ruin walls.
  }
  buildRuins(){
    // The sealed vault is a real enclosed room: its door spans the entire entrance.
    const addWall=(x,y,w,h,color=0x514b48)=>{
      const wall=this.add.rectangle(x,y,w,h,color).setStrokeStyle(2,0x887d70,.85).setDepth(4);
      this.physics.add.existing(wall,true);this.obstacles.add(wall);
      return wall;
    };
    addWall(65,1120,22,190);addWall(475,1120,22,190);addWall(270,1215,430,22);
    [[83,1038],[457,1038],[83,1200],[457,1200]].forEach(([x,y])=>{
      this.add.rectangle(x,y,30,30,0x62584d).setStrokeStyle(2,0xb09b7d).setDepth(5);
      this.add.circle(x,y-8,8,0x8c806c,.55).setDepth(6);
    });
    this.add.rectangle(270,1110,330,145,0x29383a,.24).setStrokeStyle(1,0x52686a,.45).setDepth(-1);
    for(let i=0;i<9;i++){
      const x=105+(i%3)*165,y=1060+Math.floor(i/3)*65;
      this.add.line(0,x,y,x+28,y+12,0x68706a,.35).setLineWidth(2).setDepth(1);
    }
    const archive=(x,y,w,h)=>this.add.rectangle(x,y,w,h,0x625747,.8).setStrokeStyle(3,0x9a896c,.7).setDepth(2);
    archive(145,390,150,16);archive(70,490,16,210);archive(220,600,165,16);
    archive(295,425,16,70);archive(295,555,16,90);
    [[105,425],[185,425],[105,565],[265,565]].forEach(([x,y])=>{
      this.add.rectangle(x,y,20,34,0x756953).setStrokeStyle(2,0xb19a74).setDepth(3);
      this.add.rectangle(x,y-22,26,8,0x9c8968).setDepth(3);
    });
  }
  ensurePixelTextures(){
    if(this.textures.exists('pixel-hero'))return;
    const make=(key,kind)=>{
      const g=this.make.graphics({x:0,y:0,add:false});
      const px=(x,y,w,h,col)=>{g.fillStyle(col,1);g.fillRect(x,y,w,h)};
      const line=(x,y,w,h,col)=>{px(x,y,w,h,col)};
      // 24x32 hand-built pixel sprites: crisp silhouette, layered clothing and highlights.
      if(kind==='hero'){
        px(7,1,10,5,0xe7e9f4);px(5,4,14,4,0xc9d5ed);px(4,7,4,4,0x9caed0);px(16,7,4,4,0x9caed0);
        px(7,8,10,7,0xf0c7ad);px(6,9,3,5,0x28334b);px(15,9,3,5,0x28334b);px(10,11,2,2,0x9be8ff);px(15,11,2,2,0x9be8ff);
        px(5,15,14,3,0x20283e);px(3,18,18,8,0x273b74);px(1,19,5,10,0x18223d);px(18,18,5,11,0x18223d);
        px(7,18,10,9,0x405b91);px(9,18,6,8,0xb7d7f0);px(7,26,5,5,0x20243a);px(14,26,5,5,0x20243a);
        px(6,30,7,2,0x9ba9c6);px(13,30,7,2,0x9ba9c6);px(20,15,2,12,0x9fc8e8);px(21,12,1,4,0xe9f7ff);
        px(2,22,3,3,0x8c344d);px(18,23,4,3,0x8c344d);
      }else if(kind==='npc'){
        px(7,3,10,5,0x55446d);px(5,7,14,8,0x2d2443);px(8,9,8,6,0xe6c6ad);px(10,11,2,2,0xc9e7ff);
        px(4,15,16,13,0x66517f);px(2,18,20,8,0x403253);px(7,27,5,4,0x29263a);px(13,27,5,4,0x29263a);px(5,19,3,5,0xc3a5e8);
      }else if(kind==='brute'){
        px(5,2,14,7,0x6a4834);px(3,8,18,8,0xb8794e);px(7,9,4,3,0xffd0a0);px(14,9,4,3,0xffd0a0);px(2,15,20,12,0x69402f);px(0,17,6,10,0x4a3028);px(18,17,6,10,0x4a3028);px(5,26,6,5,0x332b31);px(14,26,6,5,0x332b31);px(1,5,4,5,0xe5bd85);px(19,5,4,5,0xe5bd85);px(9,15,6,4,0x3d2926);
      }else if(kind==='wraith'){
        px(8,1,8,4,0x9deaff);px(5,5,14,8,0x6cc9ed);px(8,7,8,6,0xe3fbff);px(7,10,3,2,0x244e75);px(14,10,3,2,0x244e75);px(4,14,16,10,0x397da8);px(2,18,5,10,0x285b83);px(17,18,5,10,0x285b83);px(6,23,4,7,0x6cc9ed);px(14,23,4,7,0x6cc9ed);px(9,16,6,8,0xc3f4ff);
      }else if(kind==='hexer'){
        px(8,0,8,5,0xead0ff);px(5,4,14,6,0x583a79);px(3,9,18,7,0x302044);px(8,9,3,3,0xe6a8ff);px(14,9,3,3,0xe6a8ff);px(4,15,16,13,0x563a78);px(1,18,5,10,0x38264f);px(18,18,5,10,0x38264f);px(7,26,5,5,0x29223c);px(14,26,5,5,0x29223c);px(20,12,2,13,0xb88be8);px(19,9,4,4,0xf0dcff);
      }else if(kind==='boss'){
        px(7,0,10,6,0xff9db9);px(3,5,18,9,0x55213e);px(6,8,12,6,0xffc1d0);px(7,10,3,3,0x671e42);px(14,10,3,3,0x671e42);px(2,14,20,14,0x61284d);px(0,16,5,12,0x3a203e);px(19,16,5,12,0x3a203e);px(5,26,6,5,0x29243b);px(14,26,6,5,0x29243b);px(10,15,4,10,0xff789b);px(1,3,4,7,0xff789b);px(19,3,4,7,0xff789b);
      }else{
        px(7,3,10,6,0x353c4e);px(5,8,14,8,0x7d8799);px(8,9,8,7,0xd3d9e3);px(9,11,2,2,0xff667f);px(14,11,2,2,0xff667f);
        px(4,16,16,11,0x4c3445);px(2,18,4,8,0x30374b);px(18,18,4,8,0x30374b);px(7,26,5,5,0x292b3a);px(14,26,5,5,0x292b3a);
        px(6,18,12,3,0x9b4055);px(10,16,4,10,0x9ea8b8);px(21,14,2,11,0xadb8ca);
      }
      g.generateTexture(key,24,32);g.destroy();
    };
    make('pixel-hero','hero');make('pixel-npc','npc');make('pixel-enemy','enemy');make('pixel-brute','brute');make('pixel-wraith','wraith');make('pixel-hexer','hexer');make('pixel-boss','boss');
  }
  actor(x,y,color,detail,role='enemy'){this.ensurePixelTextures();const shadow=this.add.ellipse(0,15,34,13,0x050914,.48);const torso=this.add.rectangle(0,0,20,25,color).setStrokeStyle(2,0x0b1020).setVisible(false);const head=this.add.circle(0,-18,10,detail).setStrokeStyle(2,0x11182a).setVisible(false);const spriteKey=['hero','npc','brute','wraith','hexer','boss'].includes(role)?'pixel-'+role:'pixel-enemy';const sprite=this.add.image(0,-3,spriteKey).setOrigin(.5,.5).setScale(role==='boss'?1.85:role==='brute'?1.62:1.45);const c=this.add.container(x,y,[shadow,sprite,torso,head]);c.head=head;c.torso=torso;c.shadow=shadow;c.sprite=sprite;c.baseTint=0xffffff;c.facing=1;c.setTint=(tint)=>{sprite.setTint(tint)};c.clearTint=()=>{sprite.setTint(c.baseTint)};c.setBaseTint=(tint)=>{c.baseTint=tint;sprite.setTint(tint)};this.physics.add.existing(c);c.body.setSize(22,28);c.body.setCollideWorldBounds(true);this.tweens.add({targets:sprite,y:-5,duration:520,yoyo:true,repeat:-1,ease:'Sine.easeInOut'});this.tweens.add({targets:shadow,scaleX:.88,duration:520,yoyo:true,repeat:-1,ease:'Sine.easeInOut'});return c}
  spawn(x,y,hp,boss,type='stalker'){const palette={shadow:[0x17233c,0x9fe8ff],stalker:[0x41434d,0xd9e1eb],brute:[0x59402f,0xffb36b],wraith:[0x263e58,0x77dfff],hexer:[0x49305f,0xd5a2ff],boss:[0x421d50,0xff7a9c]};const colors=palette[type]||palette.stalker;let e=this.actor(x,y,colors[0],colors[1],type==='stalker'?'enemy':type);const spriteTints={shadow:0x9bcbff,stalker:0xc5cbd6,brute:0xffbd83,wraith:0x79dcff,hexer:0xcda0ff,boss:0xff789b};e.setBaseTint(spriteTints[type]||0xffffff);e.hp=hp;e.maxHp=hp;e.isBoss=boss;e.enemyType=type;e.attackPulse=0;const wide=boss?48:30;e.hpBack=this.add.rectangle(0,boss?-48:-39,wide,5,0x170e1b).setStrokeStyle(1,0xaaa0b9);e.hpFill=this.add.rectangle(-wide/2, boss?-48:-39,wide,3,0xe66b78).setOrigin(0,0.5);e.add([e.hpBack,e.hpFill]);if(type==='shadow'){e.add(this.add.circle(0,0,23,0x548cff,.18).setStrokeStyle(2,0x9fe8ff,.8));e.add(this.add.triangle(0,-29,-10,14,0,-3,10,14,0x9fe8ff));}else if(type==='brute'){e.add(this.add.triangle(-12,-27,0,10,8,0,16,10,0xffb36b));e.add(this.add.triangle(12,-27,0,10,8,0,16,10,0xffb36b))}else if(type==='wraith'){e.add(this.add.circle(0,2,15,0x6fdcff,.18));e.setAlpha(.88)}else if(type==='hexer'){e.add(this.add.triangle(0,-29,-12,16,0,0,12,16,0xb88be8));e.add(this.add.circle(0,-18,3,0xffffff))}else if(boss){e.add(this.add.circle(0,-18,17,0xff547f,.18).setStrokeStyle(2,0xff9ab3))}if(type==='wraith')this.tweens.add({targets:e,alpha:.62,duration:700,yoyo:true,repeat:-1,ease:'Sine.easeInOut'});else if(boss)this.tweens.add({targets:e,scaleX:1.07,scaleY:1.07,duration:850,yoyo:true,repeat:-1,ease:'Sine.easeInOut'});else if(type==='brute')this.tweens.add({targets:e.torso,scaleX:1.08,duration:900,yoyo:true,repeat:-1,ease:'Sine.easeInOut'});this.enemies.add(e);return e}
  updateEnemyBar(e){if(!e?.active||!e.hpFill)return;const w=e.isBoss?48:30;e.hpFill.width=w*Phaser.Math.Clamp(e.hp/e.maxHp,0,1);e.hpFill.fillColor=e.hp/e.maxHp<.3?0xff3d4f:0xe66b78}
  beginShadowDash(e){if(!e?.active||e.shadowWindup>0||e.shadowDash)return false;const targetX=this.player.x,targetY=this.player.y;const line=this.add.line(0,0,e.x,e.y,targetX,targetY,0x79bfff,.82).setOrigin(0,0).setLineWidth(3).setDepth(43);const mark=this.add.circle(targetX,targetY,23,0x579bff,.18).setStrokeStyle(2,0xbcecff).setDepth(43);e.shadowTarget={x:targetX,y:targetY,line,mark};e.shadowWindup=620;e.body.setVelocity(0,0);this.tweens.add({targets:mark,scale:1.45,alpha:.04,duration:620,ease:'Sine.easeIn'});return true;}
  updateShadowHunter(e,dt,d){e.shadowCooldown=Math.max(0,(e.shadowCooldown||0)-dt);if(e.shadowWindup>0){e.shadowWindup-=dt;e.body.setVelocity(0,0);if(e.shadowWindup<=0){const t=e.shadowTarget;if(t?.line?.active)t.line.destroy();if(t?.mark?.active)t.mark.destroy();e.shadowTarget=null;const dx=(t?.x??this.player.x)-e.x,dy=(t?.y??this.player.y)-e.y,len=Math.max(1,Math.hypot(dx,dy));e.shadowDash={vx:dx/len,vy:dy/len,remaining:520,hit:false};e.body.setVelocity(e.shadowDash.vx*390,e.shadowDash.vy*390)}return}if(e.shadowDash){const dash=e.shadowDash;dash.remaining-=dt;e.body.setVelocity(dash.vx*390,dash.vy*390);if(!dash.hit&&this.invuln<=0&&Phaser.Math.Distance.Between(e.x,e.y,this.player.x,this.player.y)<34){dash.hit=true;this.hitPlayer(e)}if(dash.remaining<=0){e.shadowDash=null;e.body.setVelocity(0,0);e.shadowCooldown=2700}return}if(d<330&&e.shadowCooldown<=0){this.beginShadowDash(e);return}if(d>28&&d<330){const a=Math.atan2(this.player.y-e.y,this.player.x-e.x);e.body.setVelocity(Math.cos(a)*62,Math.sin(a)*62)}else e.body.setVelocity(0,0)}
  fireHexer(e,targetX=this.player.x,targetY=this.player.y){const dx=targetX-e.x,dy=targetY-e.y,len=Math.max(1,Math.hypot(dx,dy)),vx=dx/len*190,vy=dy/len*190;const p=this.add.circle(e.x,e.y,7,0xc58cff).setStrokeStyle(2,0xf0dcff).setDepth(44);this.physics.add.existing(p);p.body.setAllowGravity(false);p.body.setCircle(7);p.life=2100;this.enemyProjectiles.add(p);p.body.setVelocity(vx,vy);p.body.velocity.set(vx,vy);return p;}
  startHexerCast(e){if(!e?.active||this.mageCast)return false;const targetX=this.player.x,targetY=this.player.y;const line=this.add.line(0,0,e.x,e.y,targetX,targetY,0xc58cff,.72).setOrigin(0,0).setLineWidth(3).setDepth(43);const mark=this.add.circle(targetX,targetY,19,0xc58cff,.16).setStrokeStyle(2,0xe2c7ff).setDepth(43);this.mageCast={enemy:e,targetX,targetY,remaining:560,line,mark};e.castGlow=this.add.circle(0,-18,24,0xc58cff,.22).setStrokeStyle(2,0xe0c2ff);e.add(e.castGlow);this.tweens.add({targets:e.castGlow,scale:1.45,alpha:.04,duration:560,ease:'Sine.easeIn'});return true;}
  clearHexerCast(){const c=this.mageCast;if(!c)return;if(c.line?.active)c.line.destroy();if(c.mark?.active)c.mark.destroy();if(c.enemy?.castGlow?.active)c.enemy.castGlow.destroy();if(c.enemy)c.enemy.castGlow=null;this.mageCast=null;}
  startDodge(){
  if(!this.dodge||this.dodge.cooldown>0||this.dodge.active)return false;
  let x=this.joy.active?this.joy.x:((this.keys.D.isDown||this.keys.RIGHT.isDown?1:0)-(this.keys.A.isDown||this.keys.LEFT.isDown?1:0));
  let y=this.joy.active?this.joy.y:((this.keys.S.isDown||this.keys.DOWN.isDown?1:0)-(this.keys.W.isDown||this.keys.UP.isDown?1:0));
  let len=Math.hypot(x,y);
  if(len<.1){x=this.lastMove.x;y=this.lastMove.y;len=Math.hypot(x,y)||1}
  x/=len;y/=len;
  this.dodge={active:true,remaining:240,cooldown:1250,vx:x*650,vy:y*650};
  this.invuln=Math.max(this.invuln,300);
  this.player.setAlpha(.62);
  this.hint('УКЛОНЕНИЕ!');
  return true;
 }
 bindChapterOneMultiTouch(){
  const canvas=this.game.canvas;canvas.style.touchAction='none';this.chapterPointers=new Map();
  const point=e=>{const r=canvas.getBoundingClientRect();return{x:(e.clientX-r.left)*W/r.width,y:(e.clientY-r.top)*H/r.height};};
  const release=id=>{this.chapterPointers.delete(id);if(this.joy.id===id){this.joy.active=false;this.joy.id=null;this.joy.x=this.joy.y=0;this.jk.setPosition(78,H-92)}};
  this._chDown=e=>{if(e.pointerType==='mouse'&&e.button!==0)return;e.preventDefault();const p=point(e);this.chapterPointers.set(e.pointerId,p);try{canvas.setPointerCapture(e.pointerId)}catch{}
   if(p.x<160&&p.y>H-190){if(!this.joy.active){this.joy.active=true;this.joy.id=e.pointerId;this.setJoy(p)}}
   else if(p.x>W-118&&p.y>H-140)this.attack();
   else if(p.x>W-195&&p.x<W-115&&p.y>H-100)this.dash();
   else if(p.x>W-285&&p.x<W-205&&p.y>H-100)this.useSkill();
   else if(p.x>W-112&&p.y>H-300&&p.y<H-205)this.interactPressed=true;
  };
  this._chMove=e=>{if(!this.chapterPointers.has(e.pointerId))return;e.preventDefault();const p=point(e);this.chapterPointers.set(e.pointerId,p);if(this.joy.active&&this.joy.id===e.pointerId)this.setJoy(p)};
  this._chUp=e=>{e.preventDefault();release(e.pointerId)};this._chCancel=e=>release(e.pointerId);
  canvas.addEventListener('pointerdown',this._chDown,{passive:false});canvas.addEventListener('pointermove',this._chMove,{passive:false});canvas.addEventListener('pointerup',this._chUp,{passive:false});canvas.addEventListener('pointercancel',this._chCancel);
  this.events.once(Phaser.Scenes.Events.SHUTDOWN,()=>{canvas.removeEventListener('pointerdown',this._chDown);canvas.removeEventListener('pointermove',this._chMove);canvas.removeEventListener('pointerup',this._chUp);canvas.removeEventListener('pointercancel',this._chCancel)});
 }
 setJoy(p){let dx=p.x-78,dy=p.y-(H-92),len=Math.min(34,Math.hypot(dx,dy)),a=Math.atan2(dy,dx);this.joy.x=Math.cos(a)*len/34;this.joy.y=Math.sin(a)*len/34;this.jk.setPosition(78+this.joy.x*28,H-92+this.joy.y*28)}
  hint(t){this.notice.setText(t);this.noticeTime=3400}
  hudUpdate(){this.hud.setText('❤ '+this.hp+'/100   Ур. '+this.level+'\n✦ '+this.coins+' мон.   Враги: '+Math.min(this.kills,3)+'/3')}
  save(){try{localStorage.setItem(SAVE,JSON.stringify({version:1,playerX:this.player.x,playerY:this.player.y,hp:this.hp,coins:this.coins,collectedShards:this.collectedShards,level:this.level,xp:this.xp,attackPower:this.attackPower,kills:this.kills,weaponIndex:this.weaponIndex,armorIndex:this.armorIndex,weaponOwned:this.weaponOwned,armorOwned:this.armorOwned,questClaimed:this.questClaimed,shardRewardClaimed:this.shardRewardClaimed,npcTruthKnown:this.npcTruthKnown,shadowHunterDefeated:this.shadowHunterDefeated,hunterEchoFound:this.hunterEchoFound,bossIntroSeen:this.bossIntroSeen,cacheOpened:this.cacheOpened,guardianDefeated:this.guardianDefeated,reliquaryOpened:this.reliquaryOpened,puzzleStep:this.puzzleStep,vaultOpened:this.vaultOpened,bossDefeated:this.bossDefeated,currentRegion:this.currentRegion||'first',updatedAt:Date.now()}))}catch{this.hint('Не удалось сохранить прогресс: память браузера недоступна.')}}
  openCache(){if(this.cacheOpened){this.hint('Сундук уже пуст.');return}this.cacheOpened=true;this.coins+=20;this.cache.list[1].setFillStyle(0x45352b);this.cache.list[2].setVisible(false);this.hint('Тайник найден! +20 монет и 40 опыта.');this.gainXp(40);this.hudUpdate();this.save()}
  openHunterEcho(){if(!this.shadowHunterDefeated){this.hint('Эхо молчит. Сначала победи Охотника из тени.');return}if(this.hunterEchoFound){this.hint('Воспоминание уже сохранено в осколке.');return}this.hunterEchoFound=true;this.hunterEcho.setVisible(false);this.coins+=30;this.hint('Эхо восточного тракта: король приказал Охотнику стереть свидетелей ритуала. +30 монет и 60 опыта.');this.gainXp(60);this.save()}
  openReliquary(){if(!this.guardianDefeated){this.hint('Реликварий запечатан. Сначала одолей проклятого дозорного.');return}if(this.reliquaryOpened){this.hint('Реликварий уже пуст.');return}this.reliquaryOpened=true;this.coins+=35;this.gainXp(75);this.reliquary.list[2].setVisible(false);this.reliquary.list[0].setFillStyle(0x34313e);this.hint('Печать дозорного получена! +35 монет и 75 опыта.');this.save()}
  openVault(){if(this.puzzleStep!==3){this.hint('Сначала открой скрытый проход: Страж → Исток → Корона.');return}if(this.vaultOpened){this.hint('Тайник уже пуст.');return}this.vaultOpened=true;this.coins+=45;this.vaultChest.list[1].setFillStyle(0x45352b);this.vaultChest.list[2].setVisible(false);this.hint('Секретный тайник найден! +45 монет и 90 опыта.');this.gainXp(90);this.save()}
  defeatEnemy(e){if(!e?.active)return;if(e.isShadowHunter&&!this.shadowHunterDefeated){this.shadowHunterDefeated=true;this.coins+=40;this.hint('Охотник повержен! Восточный тракт очищен. +40 монет и 80 опыта.');this.gainXp(80)}if(e.meleeMark?.active)e.meleeMark.destroy();if(e.bruteMark?.active)e.bruteMark.destroy();if(e.shadowTarget?.line?.active)e.shadowTarget.line.destroy();if(e.shadowTarget?.mark?.active)e.shadowTarget.mark.destroy();e.shadowTarget=null;if(this.mageCast?.enemy===e)this.clearHexerCast();const boss=e.isBoss;if(boss){this.bossDefeated=true;this.coins+=100}if(e.optionalGuardian){this.guardianDefeated=true;this.coins+=25;this.hint('Проклятый дозорный пал. +25 монет. Путь к реликварию открыт!');this.save()}e.destroy();this.kills++;if(this.kills>=3&&!this.questClaimed){this.questClaimed=true;this.coins+=15;this.hint('Задание выполнено: зачистка руин. Награда: 15 монет!')}this.gainXp(boss?100:25);this.save();if(boss)this.end(true)}
  impactBurst(x,y){this.combatImpactCount++;for(let i=0;i<7;i++){const a=(Math.PI*2*i/7)+Phaser.Math.FloatBetween(-.18,.18),r=Phaser.Math.Between(18,42),dot=this.add.circle(x,y,Phaser.Math.Between(2,4),i%2?0x9be9ff:0xffd18a).setDepth(45);this.tweens.add({targets:dot,x:x+Math.cos(a)*r,y:y+Math.sin(a)*r-8,alpha:0,scale:.2,duration:260,ease:'Cubic.Out',onComplete:()=>dot.destroy()})}this.cameras.main.shake(75,.0018)}
  attack(){
    if(this.attackCD>0||this.ended||this.pausedGame)return false;
    this.comboStep=this.comboTimer>0?((this.comboStep||0)%3)+1:1;
    this.comboTimer=760;this.attackCD=this.comboStep===3?520:330;
    const mult=[1,1.2,1.6],damage=Math.round((this.attackPower+this.weaponIndex*8)*mult[this.comboStep-1]);
    const dir=this.lastMove||{x:0,y:1},reach=this.comboStep===3?112:88;
    this.tweens.add({targets:this.player.sprite,angle:this.player.sprite.angle+Phaser.Math.DegToRad(this.comboStep===3?52:28),scaleX:this.comboStep===3?1.95:1.75,scaleY:this.comboStep===3?1.4:1.28,duration:85,yoyo:true,ease:'Quad.easeOut'});
    const slash=this.add.arc(this.player.x,this.player.y-12,reach*.72,-62,62,false,0x9feaff,.12).setStrokeStyle(this.comboStep===3?6:3,this.comboStep===3?0xffd36d:0x9feaff,.95).setDepth(205);
    slash.rotation=Math.atan2(dir.y,dir.x);
    this.tweens.add({targets:slash,alpha:0,scaleX:1.3,scaleY:1.3,duration:230,onComplete:()=>slash.destroy()});
    this.enemies.getChildren().slice().forEach(e=>{
      if(!e.active)return;
      const dx=e.x-this.player.x,dy=e.y-this.player.y,d=Math.hypot(dx,dy);
      if(d>reach||(dx*dir.x+dy*dir.y)/(d||1)<-.25)return;
      e.hp-=damage;if(e.isBoss)this.updateAshBossPhase(e);this.updateEnemyBar(e);this.impactBurst(e.x,e.y-12);
      if(e.body)e.body.setVelocity(dx/(d||1)*(this.comboStep===3?390:140),dy/(d||1)*(this.comboStep===3?390:140));
      const dmg=this.add.text(e.x,e.y-48,'-'+damage,{fontSize:this.comboStep===3?19:14,color:this.comboStep===3?'#ffe08a':'#fff1d2',stroke:'#27152a',strokeThickness:3}).setOrigin(.5);
      this.tweens.add({targets:dmg,y:dmg.y-24,alpha:0,duration:450,onComplete:()=>dmg.destroy()});
      e.setTint(0xffffff);this.time.delayedCall(100,()=>e.active&&e.clearTint());if(e.hp<=0)this.defeatEnemy(e);
    });
    this.hint('КОМБО '+this.comboStep+'/3'+(this.comboStep===3?' · СИЛЬНЫЙ УДАР':''));
    return true;
  }
  useSkill(){if(this.ended||this.pausedGame||this.skillCD>0)return;this.skillCD=6000;let hit=0;this.enemies.getChildren().slice().forEach(e=>{if(e.active&&Phaser.Math.Distance.Between(this.player.x,this.player.y,e.x,e.y)<155){e.hp-=45;if(e.isBoss)this.updateAshBossPhase(e);this.updateEnemyBar(e);this.impactBurst(e.x,e.y-12);const dmg=this.add.text(e.x,e.y-48,'-45',{fontSize:15,color:'#a8f3ff',stroke:'#13263a',strokeThickness:3}).setOrigin(.5);this.tweens.add({targets:dmg,y:dmg.y-30,alpha:0,duration:520,onComplete:()=>dmg.destroy()});if(e.hp<=0){hit++;this.defeatEnemy(e)}}});this.hint(hit?'Вспышка света! Побеждено целей: '+hit:'Вспышка света! Враги слишком далеко.');}
  activateRune(index){if(this.vaultOpened||this.puzzleStep===3)return;const expected=[0,1,2][this.puzzleStep];if(index===expected){this.puzzleStep++;const r=this.puzzleRunes[index];r.base.list[1].setFillStyle(0x356b63);r.base.list[2].setFillStyle(0x8be6c5);r.base.list[3].setColor('#e1fff0');this.hint(this.puzzleStep===3?'Три печати откликнулись. Скрытый проход открыт!':'Печать «'+r.label+'» активирована. ('+this.puzzleStep+'/3)');if(this.puzzleStep===3){this.secretDoor.destroy();this.obstacles.remove(this.secretDoor)}this.save()}else{this.puzzleStep=0;this.puzzleRunes.forEach(r=>{r.base.list[1].setFillStyle(0x3e4650);r.base.list[2].setFillStyle(0x172b37);r.base.list[3].setColor('#c6e8ed')});this.hint('Порядок нарушен. Печати погасли. Подсказка высечена рядом: Страж → Исток → Корона.');this.save()}}
  toggleQuests(){if(this.questUi){this.questUi.destroy(true);this.questUi=null;this.pausedGame=false;return}if(this.ended)return;this.pausedGame=true;const ui=this.add.container(0,0).setScrollFactor(0).setDepth(116);this.questUi=ui;ui.add(this.add.rectangle(W/2,H/2,W,H,0x050817,.95));ui.add(this.add.rectangle(W/2,H/2,410,520,0x17213a,.99).setStrokeStyle(2,0x7896c8));ui.add(this.add.text(W/2,175,'ЖУРНАЛ ЗАДАНИЙ',{fontSize:21,color:'#eee5ff'}).setOrigin(.5));ui.add(this.add.text(48,230,'ГЛАВНОЕ · ЗАБЫТОЕ КОРОЛЕВСТВО',{fontSize:13,color:'#a9cfff'}));ui.add(this.add.text(48,275,(this.kills>=3?'✓ ':'○ ')+'Зачистить руины: победить 3 врагов\nПрогресс: '+Math.min(3,this.kills)+'/3\nНаграда: 15 монет'+(this.questClaimed?' · получена':''),{fontSize:16,color:'#e6edff',lineSpacing:9}));ui.add(this.add.text(48,390,'ПАМЯТЬ ОСКОЛКОВ',{fontSize:13,color:'#a9cfff'}));ui.add(this.add.text(48,430,'Собрать 4 древних осколка света\nПрогресс: '+this.collectedShards.length+'/4 · Награда: 30 монет + 60 опыта'+(this.shardRewardClaimed?' · получена':'')+'\n'+(this.npcTruthKnown?'✓ Правда раскрыта':'После сбора поговорить со Странником'),{fontSize:14,color:'#e6edff',lineSpacing:7}));ui.add(this.add.text(48,500,'ВОСТОЧНЫЙ ТРАКТ\n'+(this.shadowHunterDefeated?'✓ Охотник из тени повержен · награда получена':'○ Найти и победить Охотника из тени · награда: 40 монет и 80 опыта')+'\n'+(this.hunterEchoFound?'✓ Эхо свидетеля найдено':'После победы исследовать сияние у старой стены'),{fontSize:13,color:this.shadowHunterDefeated?'#9fe8c6':'#ffd9a1',lineSpacing:6}));ui.add(this.add.text(48,555,'ТАЙНАЯ ТРОПА · '+this.puzzleStep+'/3 печатей активировано\n'+(this.vaultOpened?'Тайник найден':'Страж → Исток → Корона: открой скрытый проход')+'\nСТРАЖ ПЕПЛА · '+(this.bossDefeated?'✓ повержен':('фаза '+(this.boss?.bossPhase||1)+'/3 · победить босса')),{fontSize:13,color:'#ffd9a1',lineSpacing:6}));const close=this.add.text(W/2,635,'ЗАКРЫТЬ',{fontSize:17,color:'#fff',backgroundColor:'#5937a0',padding:13}).setOrigin(.5).setInteractive();close.on('pointerdown',()=>this.toggleQuests());ui.add(close)}
  toggleMap(){
    if(this.mapUi){this.mapUi.destroy(true);this.mapUi=null;this.pausedGame=false;return}
    if(this.ended)return;
    this.pausedGame=true;
    const ui=this.add.container(0,0).setScrollFactor(0).setDepth(115);this.mapUi=ui;
    ui.add(this.add.rectangle(W/2,H/2,W,H,0x050817,.96));
    ui.add(this.add.rectangle(W/2,H/2,410,590,0x17213a,.99).setStrokeStyle(2,0x7896c8));
    ui.add(this.add.text(W/2,140,'КАРТА · ЗАБЫТОЕ КОРОЛЕВСТВО',{fontSize:17,color:'#eee5ff'}).setOrigin(.5));
    const map={x:125,y:220,w:230,h:307};
    ui.add(this.add.rectangle(map.x+map.w/2,map.y+map.h/2,map.w,map.h,0x263b35).setStrokeStyle(2,0x78927c));
    const point=(x,y,color,r=5)=>ui.add(this.add.circle(map.x+x/1440*map.w,map.y+y/1920*map.h,r,color).setStrokeStyle(1,0x101a22,.8));
    // Four collected-memory locations, optional branches, and the final guardian.
    [[340,500],[700,720],[300,980],[670,1130]].forEach(([x,y],i)=>point(x,y,this.collectedShards.includes(i)?0x72eaff:0x687b82,5));
    point(805,790,this.reliquaryOpened?0x777777:this.guardianDefeated?0x9eeaff:0xff9a75,6);
    point(270,1120,this.vaultOpened?0x777777:this.puzzleStep===3?0x9eeaff:0xb78a58,6);
    point(1110,180,0x9ab78c,5);point(1110,1370,0x9ab78c,5);point(1300,1515,this.shadowHunterDefeated?0x777777:0x78bfff,7);
    point(720,1810,this.boss?.active?0xff7777:0x777777,7);
    const playerX=Phaser.Math.Clamp(this.player.x,0,1440),playerY=Phaser.Math.Clamp(this.player.y,0,1920);
    point(playerX,playerY,0xffd66e,7);
    ui.add(this.add.text(W/2,555,'Жёлтая — ты · Голубые — осколки · Красная — Страж Пепла',{fontSize:11,color:'#cbd8ef',align:'center'}).setOrigin(.5));
    ui.add(this.add.text(W/2,580,'Зелёные — маршруты · Голубая — Охотник из тени · Оранжевая — крипта',{fontSize:11,color:'#cbd8ef',align:'center'}).setOrigin(.5));
    const close=this.add.text(W/2,660,'ЗАКРЫТЬ КАРТУ',{fontSize:17,color:'#fff',backgroundColor:'#5937a0',padding:13}).setOrigin(.5).setInteractive();
    close.on('pointerdown',()=>this.toggleMap());ui.add(close);
  }
  gainXp(amount){this.xp+=amount;let needed=this.level*100;while(this.xp>=needed){this.xp-=needed;this.level++;this.attackPower+=4;this.hp=Math.min(100,this.hp+20);this.hint('Уровень повышен! Теперь уровень '+this.level+'. Сила атаки увеличена.');needed=this.level*100}this.hudUpdate();this.save()}
  toggleInventory(){if(this.inventoryUi){this.inventoryUi.destroy(true);this.inventoryUi=null;this.pausedGame=false;return}if(this.ended)return;this.pausedGame=true;const ui=this.add.container(0,0).setScrollFactor(0).setDepth(110);this.inventoryUi=ui;ui.add(this.add.rectangle(W/2,H/2,W,H,0x050817,.96));ui.add(this.add.rectangle(W/2,H/2,430,700,0x17213a,.99).setStrokeStyle(2,0x8e78c8));ui.add(this.add.text(W/2,75,'СНАРЯЖЕНИЕ И ЛАВКА',{fontSize:20,color:'#eee5ff'}).setOrigin(.5));ui.add(this.add.text(38,118,'Ур. '+this.level+'  ·  HP '+this.hp+'/100  ·  '+this.coins+' монет',{fontSize:14,color:'#f0f3ff'}));ui.add(this.add.text(38,158,'ОРУЖИЕ',{fontSize:15,color:'#a9cfff'}));const weapons=[['Ржавый клинок',0,0],['Меч стража',25,8],['Клинок света',60,16]];weapons.forEach(([name,cost,bonus],i)=>{const owned=this.weaponOwned.includes(i),equipped=this.weaponIndex===i;const label=(equipped?'✓ ':'')+name+'  +'+bonus+' урона'+(owned?(equipped?' · надето':' · надеть'):' · '+cost+' мон.');const b=this.add.text(38,190+i*43,label,{fontSize:14,color:owned?'#e7efff':'#c6b8a8',backgroundColor:equipped?'#315b50':'#26334f',padding:{x:8,y:8}}).setInteractive();b.on('pointerdown',()=>{if(owned){this.weaponIndex=i}else if(this.coins>=cost){this.coins-=cost;this.weaponOwned.push(i);this.weaponIndex=i;this.hint('Куплено: '+name)}else{this.hint('Не хватает монет: нужно '+cost)}this.save();this.toggleInventory();this.toggleInventory()});ui.add(b)});ui.add(this.add.text(38,335,'БРОНЯ',{fontSize:15,color:'#a9cfff'}));const armors=[['Поношенная одежда',0,0],['Кожаная броня',30,25],['Доспех света',70,45]];armors.forEach(([name,cost,def],i)=>{const owned=this.armorOwned.includes(i),equipped=this.armorIndex===i;const label=(equipped?'✓ ':'')+name+'  −'+def+'% урона'+(owned?(equipped?' · надета':' · надеть'):' · '+cost+' мон.');const b=this.add.text(38,367+i*43,label,{fontSize:14,color:owned?'#e7efff':'#c6b8a8',backgroundColor:equipped?'#315b50':'#26334f',padding:{x:8,y:8}}).setInteractive();b.on('pointerdown',()=>{if(owned){this.armorIndex=i}else if(this.coins>=cost){this.coins-=cost;this.armorOwned.push(i);this.armorIndex=i;this.hint('Куплено: '+name)}else{this.hint('Не хватает монет: нужно '+cost)}this.save();this.toggleInventory();this.toggleInventory()});ui.add(b)});ui.add(this.add.text(38,515,'РЮКЗАК',{fontSize:15,color:'#a9cfff'}));ui.add(this.add.text(38,548,'✦ Осколки света: '+this.collectedShards.length+'/4\nПобеждено врагов: '+this.kills+'\nСила атаки: '+(this.attackPower+this.weaponIndex*8)+'\nСнижение урона: '+[0,25,45][this.armorIndex]+'%',{fontSize:15,color:'#dce7fa',lineSpacing:7}));const close=this.add.text(W/2,690,'ВЕРНУТЬСЯ В ИГРУ',{fontSize:17,color:'#fff',backgroundColor:'#5937a0',padding:12}).setOrigin(.5).setInteractive();close.on('pointerdown',()=>this.toggleInventory());ui.add(close)}
  dash(){if(this.ended||this.pausedGame||this.dashCD>0)return;let v=this.move||new Phaser.Math.Vector2();if(!v.lengthSq())v=new Phaser.Math.Vector2(this.lastMove?.x||0,this.lastMove?.y||-1);this.dashCD=900;this.dashingUntil=this.time.now+150;this.invuln=Math.max(this.invuln,260);const ghost=this.add.image(this.player.x,this.player.y-3,this.player.sprite.texture.key).setOrigin(.5).setScale(this.player.sprite.scaleX,this.player.sprite.scaleY).setFlipX(this.player.sprite.flipX).setTint(0x9ceaff).setAlpha(.48).setDepth(this.player.depth-1);this.dashAfterimageCount++;this.tweens.add({targets:ghost,x:ghost.x-v.x*24,y:ghost.y-v.y*24,alpha:0,scaleX:ghost.scaleX*.82,scaleY:ghost.scaleY*.82,duration:230,ease:'Cubic.Out',onComplete:()=>ghost.destroy()});this.cameras.main.shake(65,.0012);this.player.body.setVelocity(v.x*440,v.y*440);this.time.delayedCall(150,()=>{if(this.player?.active&&this.time.now>=this.dashingUntil)this.player.body.setVelocity(0,0)})}
  collectShard(s){if(!s?.active)return;const id=s.shardId;if(this.collectedShards.includes(id)){s.destroy();return}this.collectedShards.push(id);s.destroy();this.coins++;const memories=['Королевский архив: «В ночь перед катастрофой двор приказал запечатать солнечный храм».','Память стражника: «Нам велели не выпускать жителей из нижнего города. Приказ пришёл из самого дворца».','Запись учёного: «Источник не погас сам. Его сердце перегрузили, пытаясь подчинить свет короне».','Последнее воспоминание: «Король знал цену ритуала. Он выбрал власть — и обрёк целый мир».'];this.hint('Осколок '+(id+1)+'/4 · '+memories[id]);if(this.collectedShards.length===4&&!this.shardRewardClaimed){this.shardRewardClaimed=true;this.coins+=30;this.hint('Все воспоминания собраны! Награда за тайну: +30 монет и 60 опыта.');this.gainXp(60)}this.hudUpdate();this.save()}
  beginBruteSlam(e){if(!e?.active||e.bruteCooldown>0||e.bruteWindup>0)return;e.bruteWindup=680;e.bruteCooldown=2100;e.bruteMark=this.add.circle(e.x,e.y,78,0xff8a45,.18).setStrokeStyle(3,0xffb36b).setDepth(45);this.tweens.add({targets:e.bruteMark,scale:1.18,alpha:.08,duration:680,ease:'Sine.easeIn',onComplete:()=>{if(e.bruteMark?.active)e.bruteMark.destroy()}})}
  beginEnemyStrike(e){if(!e?.active||e.isBoss||e.enemyType==='hexer'||e.meleeCooldown>0||e.meleeWindup>0)return;e.meleeWindup=420;e.meleeTarget={x:this.player.x,y:this.player.y};e.meleeMark=this.add.circle(this.player.x,this.player.y,34,0xff425e,.22).setStrokeStyle(3,0xff718b).setDepth(46);this.meleeTelegraphCount++;this.tweens.add({targets:e.meleeMark,scale:1.55,alpha:.05,duration:420,ease:'Sine.easeIn',onComplete:()=>{if(e.meleeMark?.active)e.meleeMark.destroy()}})}
  triggerBossIntro(){if(this.bossIntroSeen||!this.boss?.active)return;this.bossIntroSeen=true;this.save();this.cameras.main.shake(420,.003);const line=this.add.text(W/2,H-205,'СТРАЖ ПЕПЛА\n«Король уже забрал солнце. Ты принесёшь мне только пепел».',{fontSize:14,color:'#ffe0d1',align:'center',wordWrap:{width:390},backgroundColor:'#24141d',padding:{x:12,y:9},stroke:'#160b12',strokeThickness:3}).setOrigin(.5).setScrollFactor(0).setDepth(55).setAlpha(0);this.tweens.add({targets:line,alpha:1,duration:260,yoyo:true,hold:2100, onComplete:()=>line.destroy()})}
  updateAshBossPhase(e){if(!e?.active||!e.isBoss)return;const phase=e.hp<=e.maxHp*.3?3:e.hp<=e.maxHp*.65?2:1;if(phase===e.bossPhase)return;e.bossPhase=phase;e.enraged=phase>=2;e.setBaseTint(phase===3?0xff263f:phase===2?0xe56b45:0xff789b);const radius=phase===3?58:phase===2?48:39;const aura=this.add.circle(0,0,radius,phase===3?0xff1738:0xff6a38,.18).setStrokeStyle(3,phase===3?0xff8292:0xffbd83);e.add(aura);e.enrageAura=aura;this.tweens.add({targets:aura,scale:1.3,alpha:.04,duration:520,yoyo:true,repeat:-1,ease:'Sine.easeInOut'});this.bossAttackCD=Math.min(this.bossAttackCD,phase===3?1100:1600);this.bossAshCD=Math.min(this.bossAshCD,phase===3?700:1300);this.hint(phase===2?'Страж Пепла расколол печать! Началась вторая фаза. Берегись пепельных волн.':'Страж Пепла сгорает изнутри! Последняя фаза — уклоняйся от широкой пепельной волны.');}
  enrageBoss(e){this.updateAshBossPhase(e)}
  hitPlayer(e){if(this.invuln>0||!e.active)return;this.invuln=850;const raw=e.isBoss?20:e.enemyType==='brute'?13:e.enemyType==='wraith'?6:e.enemyType==='hexer'?9:8;const reduction=[0,.25,.45][this.armorIndex]||0;this.hp=Math.max(0,this.hp-Math.max(1,Math.round(raw*(1-reduction))));this.player.setTint(0xff7777);this.time.delayedCall(180,()=>this.player.active&&this.player.clearTint());this.hudUpdate();this.save();if(!this.hp)this.end(false)}
  enterAshenReach(){if(!this.bossDefeated){this.hint('Северный путь ещё запечатан.');return}this.currentRegion='ashen_reach';this.save();this.scene.start('ashen')}
  end(win){if(this.ended)return;this.ended=true;this.pausedGame=true;this.save();this.player.body.setVelocity(0,0);this.enemies.getChildren().forEach(e=>{e.body?.setVelocity(0,0);if(e.meleeMark?.active)e.meleeMark.destroy();if(e.bruteMark?.active)e.bruteMark.destroy()});this.enemyProjectiles?.clear(true,true);if(this.ashWave?.circle?.active)this.ashWave.circle.destroy();this.ashWave=null;this.clearHexerCast();const box=this.add.rectangle(W/2,H/2,390,330,0x0b1024,.97).setScrollFactor(0).setDepth(60).setStrokeStyle(2,0x9b7cff);this.add.text(W/2,H/2-88,win?'ПОБЕДА':'ПОРАЖЕНИЕ',{fontSize:30,color:'#f0d7ff'}).setOrigin(.5).setScrollFactor(0).setDepth(61);this.add.text(W/2,H/2-38,'Страж Пепла '+(win?'повержен.':'оказался сильнее.'),{fontSize:15,color:'#d8e5f4'}).setOrigin(.5).setScrollFactor(0).setDepth(61);if(win){const story=this.npcTruthKnown&&this.hunterEchoFound?'В пепле звучит последний голос Стража: «Я пытался остановить короля. Ритуал должен был подчинить сам Источник…»':'Пепел оседает. Но без всех найденных воспоминаний истинная причина ритуала остаётся скрытой.';const epilogue='Награда: +100 монет · +100 опыта\n'+story;this.add.text(W/2,H/2+8,epilogue,{fontSize:12,color:'#c9d8ee',align:'center',wordWrap:{width:310},lineSpacing:5}).setOrigin(.5).setScrollFactor(0).setDepth(61)}if(win&&this.bossDefeated){this.add.text(W/2,H/2+72,'ОТКРЫТЬ СЕВЕРНЫЙ ПУТЬ',{fontSize:14,color:'#fff',backgroundColor:'#315b63',padding:10}).setOrigin(.5).setScrollFactor(0).setDepth(63).setInteractive().on('pointerdown',()=>this.enterAshenReach())}this.add.text(W/2,H/2+132,'НАЧАТЬ ЗАНОВО',{fontSize:17,color:'#fff',backgroundColor:'#5831a5',padding:12}).setOrigin(.5).setScrollFactor(0).setDepth(62).setInteractive().on('pointerdown',()=>{localStorage.removeItem(SAVE);this.scene.stop();this.scene.start('menu')})}
  pauseGame(){if(this.pausedGame)return;this.save();this.pausedGame=true;this.pauseUi=this.add.container(0,0).setScrollFactor(0).setDepth(100);
    const bg=this.add.rectangle(W/2,H/2,W,H,0x050817,.88);
    const title=this.add.text(W/2,H/2-55,'ПАУЗА',{fontSize:32,color:'#f0eaff'}).setOrigin(.5);
    const btn=this.add.text(W/2,H/2+25,'ПРОДОЛЖИТЬ',{fontSize:19,color:'#fff',backgroundColor:'#5937a0',padding:16}).setOrigin(.5).setInteractive();
    btn.on('pointerdown',()=>this.resumeGame());this.pauseUi.add([bg,title,btn]);
  }
  resumeGame(){if(!this.pausedGame)return;this.pausedGame=false;if(this.pauseUi){this.pauseUi.destroy(true);this.pauseUi=null}}
  update(t,dt){if(this.pausedGame)return;if(this.ambientLights)this.ambientLights.forEach(m=>{m.phase+=dt*.001*m.speed;m.sprite.y=m.originY+Math.sin(m.phase)*9;m.sprite.alpha=.25+Math.abs(Math.sin(m.phase))*.35});this.autosaveCD+=dt;if(this.autosaveCD>=5000){this.autosaveCD=0;this.save()}this.attackCD=Math.max(0,this.attackCD-dt);this.comboTimer=Math.max(0,(this.comboTimer||0)-dt);this.skillCD=Math.max(0,this.skillCD-dt);this.dashCD=Math.max(0,this.dashCD-dt);this.invuln=Math.max(0,this.invuln-dt);if(this.noticeTime>0&&(this.noticeTime-=dt)<=0)this.notice.setText('');
    let k=this.keys,x=(k.A.isDown||k.LEFT.isDown?-1:0)+(k.D.isDown||k.RIGHT.isDown?1:0),y=(k.W.isDown||k.UP.isDown?-1:0)+(k.S.isDown||k.DOWN.isDown?1:0);if(this.joy.active){x=this.joy.x;y=this.joy.y}
    this.move=new Phaser.Math.Vector2(x,y).normalize();if(this.move.lengthSq()>.01)this.lastMove={x:this.move.x,y:this.move.y};this.comboTimer=Math.max(0,this.comboTimer-dt);
    const px=this.player.x,py=this.player.y;
    const blockers=[...this.obstacles.getChildren(),...this.naturalTrees.getChildren()];const overlapping=blockers.some(o=>o.active&&o.body&&Math.abs(px-o.x)<(this.player.body.width+o.body.width)/2&&Math.abs(py-o.y)<(this.player.body.height+o.body.height)/2);
    if(overlapping){this.player.setPosition(this.lastSafePlayer.x,this.lastSafePlayer.y);this.player.body.reset(this.lastSafePlayer.x,this.lastSafePlayer.y)}else{this.lastSafePlayer.x=px;this.lastSafePlayer.y=py}
    this.shards.slice().forEach(s=>{if(s.active&&Phaser.Math.Distance.Between(this.player.x,this.player.y,s.x,s.y)<25)this.collectShard(s)});
    this.npcNearby=Phaser.Math.Distance.Between(this.player.x,this.player.y,this.npc.x,this.npc.y)<78;this.cacheNearby=Phaser.Math.Distance.Between(this.player.x,this.player.y,235,690)<78;this.cachePrompt.setText(this.cacheNearby?(this.cacheOpened?'СУНДУК ПУСТ':'E · ОТКРЫТЬ СУНДУК'):'');this.cachePrompt.setPosition(235,650);this.hunterEchoNearby=Phaser.Math.Distance.Between(this.player.x,this.player.y,1300,1645)<82;this.hunterEchoPrompt.setText(this.hunterEchoNearby?(this.hunterEchoFound?'ЭХО СОХРАНЕНО':this.shadowHunterDefeated?'E · СЛУШАТЬ ЭХО':'ЭХО ЗАПЕЧАТАНО'):'');this.reliquaryNearby=Phaser.Math.Distance.Between(this.player.x,this.player.y,805,790)<88;this.reliquaryPrompt.setText(this.reliquaryNearby?(this.reliquaryOpened?'РЕЛИКВАРИЙ ПУСТ':this.guardianDefeated?'E · ЗАБРАТЬ ПЕЧАТЬ':'ЗАПЕРТО · ПОБЕДИ ДОЗОРНОГО'):'');this.runeNearby=this.puzzleRunes.findIndex(r=>Phaser.Math.Distance.Between(this.player.x,this.player.y,r.x,r.y)<72);this.vaultNearby=Phaser.Math.Distance.Between(this.player.x,this.player.y,270,1120)<82;this.vaultPrompt.setText(this.vaultNearby?(this.vaultOpened?'ТАЙНИК ОПУСТОШЁН':this.puzzleStep===3?'E · ОТКРЫТЬ ТАЙНИК':'ПРОХОД ЗАПЕЧАТАН'):'');this.northernGateNearby=!!this.northernGate&&Phaser.Math.Distance.Between(this.player.x,this.player.y,720,1680)<95;this.interactButton.setAlpha(this.npcNearby||this.cacheNearby||this.reliquaryNearby||this.hunterEchoNearby||this.runeNearby>=0||this.vaultNearby||this.northernGateNearby?1:.38);const interact=this.interactPressed;this.interactPressed=false;if(interact&&this.northernGateNearby){this.enterAshenReach()}else if(interact&&this.runeNearby>=0){this.activateRune(this.runeNearby)}else if(interact&&this.vaultNearby){this.openVault()}else if(interact&&this.reliquaryNearby){this.openReliquary()}else if(interact&&this.hunterEchoNearby){this.openHunterEcho()}else if(interact&&this.cacheNearby){this.openCache()}else if(this.npcNearby&&interact){if(this.npcTruthKnown){this.hint('Странник: «Теперь путь ясен. Охотник из тени стерегёт восточный тракт. Если он пал, иди к Стражу Пепла — его падение раскроет последний путь к Истоку».')}else if(this.collectedShards.length===4){this.npcTruthKnown=true;this.coins+=20;this.hint('Странник: «Король сам запустил ритуал, чтобы подчинить Источник. Страж Пепла был его последним хранителем — и последней жертвой». Правда раскрыта: +20 монет и 50 опыта.');this.gainXp(50);this.save()}else{const clues=['Странник: «Собери четыре осколка. Они покажут, что произошло в ночь, когда исчезло солнце».','Странник: «Первый осколок хранит приказ из дворца. Не верь тем, кто говорит, что солнце погасло само».','Странник: «Ты нашёл половину воспоминаний. Ищи следы у старых руин и запечатанного прохода».','Странник: «Остался последний осколок. После него я расскажу, кто приказал начать ритуал».'];this.hint(clues[Math.min(this.collectedShards.length,3)])}}if(!this.dashingUntil||this.time.now>=this.dashingUntil)this.player.body.setVelocity(this.move.x*170,this.move.y*170);if(this.move.lengthSq()){this.player.facing=this.move.x<-.08?-1:this.move.x>.08?1:this.player.facing;this.player.sprite.setFlipX(this.player.facing<0);this.player.sprite.angle=Phaser.Math.Linear(this.player.sprite.angle,Phaser.Math.Clamp(this.move.x*7,-7,7),.22);this.player.sprite.y=-4+Math.sin(t*.025)*1.6;this.player.shadow.scaleX=.82}else{this.player.sprite.angle=Phaser.Math.Linear(this.player.sprite.angle,0,.18);this.player.sprite.y=Phaser.Math.Linear(this.player.sprite.y,-3,.12);this.player.shadow.scaleX=1}
    this.enemies.getChildren().forEach(e=>{if(!e.active)return;let d=Phaser.Math.Distance.Between(e.x,e.y,this.player.x,this.player.y);e.meleeCooldown=Math.max(0,(e.meleeCooldown||0)-dt);e.bruteCooldown=Math.max(0,(e.bruteCooldown||0)-dt);if(e.enemyType==='shadow'){this.updateShadowHunter(e,dt,d);return}if(e.bruteWindup>0){e.bruteWindup-=dt;e.body.setVelocity(0,0);if(e.bruteWindup<=0){if(e.bruteMark?.active)e.bruteMark.destroy();e.bruteMark=null;if(Phaser.Math.Distance.Between(e.x,e.y,this.player.x,this.player.y)<82&&this.invuln<=0)this.hitPlayer(e)}return}if(e.enemyType==='brute'&&d<82&&e.bruteCooldown<=0){this.beginBruteSlam(e);e.body.setVelocity(0,0);return}if(e.meleeWindup>0){e.meleeWindup-=dt;e.body.setVelocity(0,0);if(e.meleeWindup<=0){if(e.meleeMark?.active)e.meleeMark.destroy();e.meleeMark=null;if(d<48&&this.invuln<=0)this.hitPlayer(e);e.meleeCooldown=1250}return}if(!e.isBoss&&e.enemyType!=='hexer'&&d<38&&e.meleeCooldown<=0){this.beginEnemyStrike(e);e.body.setVelocity(0,0);return}const a=Math.atan2(this.player.y-e.y,this.player.x-e.x);if(d>20){e.facing=Math.cos(a)<0?-1:1;e.sprite.setFlipX(e.facing<0);e.sprite.y=-3+Math.sin(t*.018+e.x*.03)*1.2}else e.sprite.y=Phaser.Math.Linear(e.sprite.y,-3,.15);if(e.enemyType==='hexer'){if(d<145)e.body.setVelocity(-Math.cos(a)*38,-Math.sin(a)*38);else if(d>230)e.body.setVelocity(Math.cos(a)*35,Math.sin(a)*35);else e.body.setVelocity(0,0)}else if(d<240){const speed=e.isBoss?(e.enraged?78:58):e.enemyType==='brute'?30:e.enemyType==='wraith'?78:52;e.body.setVelocity(Math.cos(a)*speed,Math.sin(a)*speed)}else e.body.setVelocity(0,0)});
    if(this.mageCast){const cast=this.mageCast;cast.remaining-=dt;if(!cast.enemy?.active||cast.remaining<=0){if(cast.enemy?.active)this.fireHexer(cast.enemy,cast.targetX,cast.targetY);this.clearHexerCast();this.enemyProjectileCD=2300}}else{this.enemyProjectileCD-=dt;if(this.enemyProjectileCD<=0){const mage=this.enemies.getChildren().find(e=>e.active&&e.enemyType==='hexer'&&Phaser.Math.Distance.Between(e.x,e.y,this.player.x,this.player.y)<330);if(mage)this.startHexerCast(mage)}}
    this.enemyProjectiles.getChildren().slice().forEach(p=>{p.life-=dt;if(p.life<=0||!p.active){p.destroy();return}if(Phaser.Math.Distance.Between(p.x,p.y,this.player.x,this.player.y)<22){p.destroy();if(this.invuln<=0){this.hp=Math.max(0,this.hp-Math.max(1,Math.round(11*(1-([0,.25,.45][this.armorIndex]||0)))));this.invuln=700;this.hudUpdate();this.save();this.hint('Маг поразил тебя снарядом!');if(!this.hp)this.end(false)}}});
    if(this.boss.active&&this.boss.bossPhase>=2){this.bossAshCD-=dt;if(this.ashWave){this.ashWave.remaining-=dt;if(this.ashWave.remaining<=0){const wave=this.ashWave;if(wave.circle?.active)wave.circle.destroy();this.ashWave=null;const distance=Phaser.Math.Distance.Between(this.player.x,this.player.y,this.boss.x,this.boss.y);if(distance>wave.safeRadius&&distance<wave.radius&&this.invuln<=0){const reduction=[0,.25,.45][this.armorIndex]||0;const damage=wave.phase===3?20:15;this.hp=Math.max(0,this.hp-Math.max(1,Math.round(damage*(1-reduction))));this.invuln=850;this.hudUpdate();this.save();this.hint('Пепельная волна накрыла тебя!');if(!this.hp)this.end(false)}}}else if(this.bossAshCD<=0){const phase=this.boss.bossPhase,radius=phase===3?245:190;const circle=this.add.circle(this.boss.x,this.boss.y,radius,0xff5b38,.13).setStrokeStyle(4,0xffa16b,.9).setDepth(44);this.tweens.add({targets:circle,scale:1.06,alpha:.06,duration:820,ease:'Sine.easeIn'});this.ashWave={circle,remaining:820,radius,safeRadius:phase===3?68:58,phase};this.bossAshCD=phase===3?5100:6800}}
    this.bossAttackCD-=dt;if(this.boss.active&&this.bossAttackCD<=900&&!this.bossTelegraph){this.bossTelegraph=this.add.circle(this.boss.x,this.boss.y,125,0xff3355,.16).setStrokeStyle(3,0xff718b);this.bossAttackCD=900}
    if(this.boss.active&&this.bossTelegraph&&this.bossAttackCD<=0){this.bossTelegraph.destroy();this.bossTelegraph=null;this.bossAttackCD=this.boss.enraged?2700:4200;const d=Phaser.Math.Distance.Between(this.player.x,this.player.y,this.boss.x,this.boss.y);if(d<125&&this.invuln<=0){const reduction=[0,.25,.45][this.armorIndex]||0;this.hp=Math.max(0,this.hp-Math.max(1,Math.round((this.boss.enraged?29:24)*(1-reduction))));this.invuln=850;this.hudUpdate();this.save();this.hint('Ударная волна Стража Пепла!');if(!this.hp)this.end(false)}}
    let near=this.boss.active&&Phaser.Math.Distance.Between(this.player.x,this.player.y,this.boss.x,this.boss.y)<300;if(near&&!this.bossIntroSeen)this.triggerBossIntro();this.bossLabel.setText('СТРАЖ ПЕПЛА · ФАЗА '+(this.boss.bossPhase||1)+'/3');this.bossLabel.setVisible(near);
  }
}

class AshenReach extends Phaser.Scene{
 constructor(){super('ashen')}
 create(){
  // Four simultaneous pointers: movement + attack + dodge + interaction.
  this.input.addPointer(3);
  this.WORLD_W=5200;this.WORLD_H=6920;this.physics.world.setBounds(0,0,this.WORLD_W,this.WORLD_H);this.cameras.main.setBounds(0,0,this.WORLD_W,this.WORLD_H);this.cameras.main.setBackgroundColor('#292d32');
  const rng=new Phaser.Math.RandomDataGenerator(['ashen-reach-2027']);this.add.rectangle(2600,3460,5200,6920,0x292d32).setDepth(-10);
  for(let i=0;i<1000;i++){const x=rng.between(20,5180),y=rng.between(20,6900),col=y<2300?0x514139:y<4600?0x315052:0x555966;this.add.ellipse(x,y,rng.between(12,40),rng.between(6,22),col,rng.real(.2,.5)).setDepth(-2)}
  this.add.graphics().setDepth(-1).lineStyle(34,0x766454,.4).beginPath().moveTo(500,500).lineTo(1500,1300).lineTo(2700,2300).lineTo(3900,3500).lineTo(2700,5000).lineTo(4300,6250).strokePath();
  this.stats={hp:100,coins:0,level:1,xp:0,attackPower:28,weaponIndex:0,armorIndex:0};this.progress={shards:[],camps:[],boss:false};this.defeatedCount=0;this.assaultWave=0;this.skillCooldown=0;
  try{const d=JSON.parse(localStorage.getItem(SAVE)||'null');if(d){for(const k of Object.keys(this.stats))this.stats[k]=Number(d[k])||this.stats[k];this.progress={shards:d.ashenShards||[],camps:d.ashenCamps||[],boss:!!d.ashenBoss};this.defeatedCount=Number(d.ashenKills)||0;this.assaultWave=Number(d.ashenWave)||0;this.startX=Number(d.ashenX)||500;this.startY=Number(d.ashenY)||500}}catch{}
  this.obstacles=this.physics.add.staticGroup();
  for(let i=0;i<155;i++){const x=rng.between(80,5120),y=rng.between(100,6820);if([[500,500,240],[1500,1300,260],[2700,2300,260],[3900,3500,280],[2700,5000,280],[4300,6250,330]].some(p=>Phaser.Math.Distance.Between(x,y,p[0],p[1])<p[2]))continue;const trunk=this.add.rectangle(x,y+8,17,34,0x493a36).setDepth(y);this.add.circle(x,y-20,rng.between(25,40),y<2300?0x58413b:y<4600?0x2d514b:0x666773).setDepth(y+1);const body=this.add.rectangle(x,y+10,25,26,0xffffff,0);this.physics.add.existing(body,true);this.obstacles.add(body)}
  const places=[[1500,1300,'ПЕПЕЛЬНАЯ ЧАЩА',0xc47a59],[2700,2300,'ЗАТОНУВШИЕ ЗЕРКАЛА',0x72c6c6],[3900,3500,'КРЕПОСТЬ БЕЗ ЗНАМЁН',0xb7a2dc],[2700,5000,'ЛЕДЯНОЙ РАЗЛОМ',0x9ac8ef]];places.forEach(p=>{this.add.circle(p[0],p[1],125,p[3],.12).setStrokeStyle(4,p[3]);this.add.text(p[0],p[1]-160,p[2],{fontSize:21,color:'#fff',backgroundColor:'#18202b',padding:8}).setOrigin(.5).setDepth(20)});
  this.player=this.add.container(this.startX||500,this.startY||500,[this.add.ellipse(0,14,34,13,0x080d16,.5),this.add.rectangle(0,-2,20,27,0x314b83).setStrokeStyle(2,0xa8d7ff),this.add.circle(0,-22,10,0xe7c7b1)]).setDepth(30);this.physics.add.existing(this.player);this.player.body.setSize(22,28);this.player.body.setCollideWorldBounds(true);this.cameras.main.startFollow(this.player,true,.08,.08);
  this.enemies=this.physics.add.group();this.projectiles=[];const spots=[[900,900,'stalker'],[1900,900,'wraith'],[2200,1650,'brute'],[3200,1700,'hexer'],[3400,2700,'brute'],[4400,2900,'wraith'],[4600,3900,'hexer'],[3200,3900,'stalker'],[1800,3500,'brute'],[900,4200,'wraith'],[1600,5400,'hexer'],[3500,5500,'brute'],[4600,5400,'wraith'],[800,6000,'stalker'],[1250,1700,'archer'],[2500,950,'frostling'],[2850,3100,'bomber'],[4200,2100,'archer'],[1100,3000,'frostling'],[2350,4200,'bomber'],[4900,4700,'archer'],[2600,5900,'frostling'],[3850,6000,'bomber'],[500,5000,'archer'],[3700,1150,'frostling'],[1200,6200,'bomber']];spots.forEach(p=>this.spawnEnemy(p[0],p[1],p[2]));this.lootDrops=[];this.runeTraps=[];this.enemies.getChildren().filter(e=>['brute','hexer','archer','frostling','wraith'].includes(e.typeName)).filter((e,i)=>[1,5,9,13,17].includes(i)).forEach(e=>this.promoteElite(e));this.createRuneTraps();
  this.shards=[];[[1500,1300],[2700,2300],[3900,3500],[2700,5000]].forEach((p,i)=>{if(!this.progress.shards.includes(i)){const s=this.add.star(p[0],p[1],6,13,28,0x9cecff).setStrokeStyle(3,0xe5faff);s.id=i;this.shards.push(s)}});
  this.camps=[[700,3000],[4500,1700],[4300,4700]].map((p,i)=>({x:p[0],y:p[1],id:i}));this.camps.forEach(p=>{p.marker=this.add.circle(p.x,p.y,48,0xd7b27c,this.progress.camps.includes(p.id)?.38:.12).setStrokeStyle(3,this.progress.camps.includes(p.id)?0xffd88a:0x9a7046);p.label=this.add.text(p.x,p.y-65,this.progress.camps.includes(p.id)?'ЛАГЕРЬ '+(p.id+1)+' · ЗАЖЖЁН':'ЛАГЕРЬ '+(p.id+1),{fontSize:13,color:'#f0d7b0'}).setOrigin(.5) });
  this.boss=this.progress.boss?null:this.spawnEnemy(4300,6250,'boss');if(this.boss){this.boss.hp=520;this.boss.maxHp=520;this.boss.isBoss=true;this.boss.bossPhase=1}this.bossSealOpen=this.progress.shards.length>=4&&this.progress.camps.length>=3;this.bossSeal=this.boss&&!this.bossSealOpen?this.add.circle(4300,6242,105,0x6bbbe8,.14).setStrokeStyle(5,0x9fe5ff,.9).setDepth(18):null;
  this.add.circle(500,500,48,0x6bbbe8,.18).setStrokeStyle(4,0xb7e8ff);this.add.text(500,425,'ВОЗВРАТ К РУИНАМ',{fontSize:13,color:'#d9efff',backgroundColor:'#182638',padding:6}).setOrigin(.5);
  this.hud=this.add.text(12,12,'',{fontSize:14,color:'#fff',stroke:'#07101e',strokeThickness:4}).setScrollFactor(0).setDepth(100);this.bossBarLabel=this.add.text(W/2,88,'ХРАНИТЕЛЬ СЕВЕРНОГО ИСТОКА',{fontSize:12,color:'#e6f4ff'}).setOrigin(.5).setScrollFactor(0).setDepth(100).setVisible(!!this.boss);this.bossBarBack=this.add.rectangle(W/2,108,246,9,0x101722,.95).setStrokeStyle(1,0x9ab5d0).setScrollFactor(0).setDepth(100).setVisible(!!this.boss);this.bossBarFill=this.add.rectangle(W/2-121,108,242,5,0x8ddcff).setOrigin(0,.5).setScrollFactor(0).setDepth(101).setVisible(!!this.boss);this.add.text(W-12,14,'КАРТА',{fontSize:12,color:'#fff',backgroundColor:'#26334f',padding:7}).setOrigin(1,0).setScrollFactor(0).setDepth(120).setInteractive().on('pointerdown',()=>this.toggleRegionMap());this.add.text(W-12,52,'ЗАДАНИЯ',{fontSize:12,color:'#fff',backgroundColor:'#26334f',padding:7}).setOrigin(1,0).setScrollFactor(0).setDepth(120).setInteractive().on('pointerdown',()=>this.toggleRegionQuests());this.notice=this.add.text(240,730,'',{fontSize:13,color:'#fff0c8',align:'center'}).setOrigin(.5).setScrollFactor(0).setDepth(100);
  this.joy={active:false,id:null,x:0,y:0};this.add.circle(78,708,46,0x10182c,.65).setStrokeStyle(2,0xb6d5ef,.7).setScrollFactor(0).setDepth(110);this.joyKnob=this.add.circle(78,708,20,0x91b6d6,.8).setScrollFactor(0).setDepth(111);this.add.circle(408,712,38,0x5831a5,.9).setStrokeStyle(3,0xd9b7ff).setScrollFactor(0).setDepth(110);this.add.text(408,712,'⚔',{fontSize:28}).setOrigin(.5).setScrollFactor(0).setDepth(111);
  this.dodgeButton=this.add.circle(326,712,31,0x236b79,.94).setStrokeStyle(3,0x9ceeff).setScrollFactor(0).setDepth(110);this.add.text(326,712,'↗',{fontSize:25,color:'#e6fbff'}).setOrigin(.5).setScrollFactor(0).setDepth(111);this.skillButton=this.add.circle(168,712,27,0x168b91,.94).setStrokeStyle(3,0x9cfaff).setScrollFactor(0).setDepth(110);this.add.text(168,712,'✦',{fontSize:23,color:'#eaffff'}).setOrigin(.5).setScrollFactor(0).setDepth(111);this.bindNativeMultiTouch();
  const use=this.add.circle(240,710,29,0x80622c,.96).setStrokeStyle(3,0xffdf9a).setScrollFactor(0).setDepth(110).setInteractive();this.add.text(240,710,'E',{fontSize:19,color:'#fff3d4'}).setOrigin(.5).setScrollFactor(0).setDepth(111);use.disableInteractive();this.keys=this.input.keyboard.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT,SPACE,E,SHIFT');this.input.keyboard.on('keydown-SPACE',()=>this.attack());this.input.keyboard.on('keydown-Q',()=>this.castSourceNova());this.input.keyboard.on('keydown-SHIFT',()=>this.startDodge());this.dodge={active:false,remaining:0,cooldown:0,vx:0,vy:0};this.lastMove={x:1,y:0};this.input.keyboard.on('keydown-E',()=>this.interact());this.attackCD=0;this.invuln=0;this.saveTimer=0;this.updateHud();this.hint('Северные пустоши: четыре осколка, три лагеря и Хранитель Истока.');
 }
 promoteElite(e){
  if(!e?.active||e.isElite)return false;
  e.isElite=true;e.hp=Math.round(e.hp*2.15);e.maxHp=e.hp;e.attackCD=Math.max(250,e.attackCD*.8);
  const ring=this.add.circle(0,-8,36,0xffc45c,.12).setStrokeStyle(3,0xffd36d,.95);
  const crown=this.add.star(0,-43,5,5,12,0xffd36d).setStrokeStyle(1,0xfff0bf);
  const label=this.add.text(0,-66,'ELITE',{fontSize:10,bold:true,color:'#ffe6a3',stroke:'#34210b',strokeThickness:3}).setOrigin(.5);
  e.add([ring,crown,label]);e.setScale(1.13);
  return true;
 }
 dropLoot(e){
  if(!this.lootDrops)this.lootDrops=[];
  if(!e.isElite&&e!==this.boss&&Math.random()>.68)return null;
  const type=e.isElite?'relic':Math.random()<.62?'coins':'heal';
  const color=type==='relic'?0xffd36d:type==='coins'?0xffd15c:0x79f0ad;
  const orb=this.add.circle(e.x,e.y-8,type==='relic'?13:10,color,.95).setStrokeStyle(3,0xffffff).setDepth(205);
  const glow=this.add.circle(e.x,e.y-8,20,color,.13).setStrokeStyle(2,color,.6).setDepth(204);
  const drop={x:e.x,y:e.y,type,orb,glow,amount:type==='coins'?(e.isElite?45:Phaser.Math.Between(10,22)):type==='heal'?(e.isElite?30:18):1};
  this.lootDrops.push(drop);
  return drop;
 }
 collectLoot(drop){
  if(!drop||!this.lootDrops.includes(drop))return false;
  if(drop.type==='coins'){this.stats.coins+=drop.amount;this.hint('Подобрано золото: +'+drop.amount+' монет.')}
  else if(drop.type==='heal'){const before=this.stats.hp;this.stats.hp=Math.min(100,this.stats.hp+drop.amount);this.hint('Сфера восстановления: +'+(this.stats.hp-before)+' здоровья.')}
  else{this.stats.coins+=45;this.stats.xp+=90;this.stats.attackPower+=2;this.hint('Элитная реликвия! +45 монет · +90 опыта · сила атаки +2.')}
  drop.orb.destroy();drop.glow.destroy();this.lootDrops=this.lootDrops.filter(x=>x!==drop);this.updateHud();this.save();return true;
 }
 updateLoot(){
  if(!this.lootDrops)return;
  this.lootDrops.slice().forEach(d=>{
   d.glow.setPosition(d.x,d.y-8);d.orb.setPosition(d.x,d.y-8);
   d.orb.setPosition(d.x,d.y-8+Math.sin(this.time.now*.006+d.x)*5);
   if(Phaser.Math.Distance.Between(this.player.x,this.player.y,d.x,d.y)<48)this.collectLoot(d);
  });
 }
 createRuneTraps(){
  const positions=[[1750,2050],[3150,2850],[4100,4200],[1850,4750],[3600,5900]];
  positions.forEach((p,i)=>{
   const glow=this.add.circle(p[0],p[1],66,0xe05d76,.10).setStrokeStyle(3,0xe9879b,.55).setDepth(12);
   const core=this.add.circle(p[0],p[1],12,0xc45c78,.28).setStrokeStyle(2,0xffc1d0,.7).setDepth(13);
   this.runeTraps.push({x:p[0],y:p[1],id:i,glow,core,warning:0,cooldown:0,armed:true});
  });
 }
 resolveRuneTrap(trap){
  if(!trap||!trap.armed)return false;
  const d=Phaser.Math.Distance.Between(this.player.x,this.player.y,trap.x,trap.y);
  const hit=d<118&&this.invuln<=0;
  if(hit){
   const armor=[0,.25,.45][this.stats.armorIndex]||0,damage=Math.max(1,Math.round(18*(1-armor)));
   this.stats.hp=Math.max(0,this.stats.hp-damage);this.invuln=650;this.slowUntil=this.time.now+1200;
   this.hint('Рунная ловушка сработала! −'+damage+' здоровья и замедление.');
   this.cameras.main.shake(150,.003);this.updateHud();
  }else this.hint('Ты успел покинуть зону рунной ловушки!');
  trap.warning=0;trap.cooldown=5200;trap.armed=false;trap.glow.setFillStyle(0x68717d,.08).setStrokeStyle(2,0x89929d,.35);trap.core.setFillStyle(0x68717d,.12);
  this.save();return hit;
 }
 updateRuneTraps(dt){
  if(!this.runeTraps)return;
  this.runeTraps.forEach(trap=>{
   if(trap.cooldown>0){trap.cooldown=Math.max(0,trap.cooldown-dt);if(trap.cooldown===0){trap.armed=true;trap.glow.setFillStyle(0xe05d76,.10).setStrokeStyle(3,0xe9879b,.55);trap.core.setFillStyle(0xc45c78,.28)}return}
   if(!trap.armed)return;
   if(trap.warning>0){
    trap.warning-=dt;const pulse=.3+Math.abs(Math.sin(this.time.now*.02))*.45;
    trap.glow.setAlpha(pulse);trap.glow.setStrokeStyle(5,0xff8ca8,.95);
    if(trap.warning<=0)this.resolveRuneTrap(trap);
   }else if(Phaser.Math.Distance.Between(this.player.x,this.player.y,trap.x,trap.y)<82){
    trap.warning=720;this.hint('Рунная ловушка! Уходи с красного круга!');
   }
  });
 }
 fireNorthernShot(e,kind){
  const angle=Math.atan2(this.player.y-e.y,this.player.x-e.x);
  const make=(a,speed,damage,radius,color,life,slow=0)=>{
   const orb=this.add.circle(e.x,e.y-8,radius,color).setStrokeStyle(2,0xf2f5ff).setDepth(200);
   this.projectiles.push({orb,vx:Math.cos(a)*speed,vy:Math.sin(a)*speed,life,damage,kind,slow});
  };
  if(kind==='arrow'){make(angle,350,10,6,0xffd18a,1650);e.attackCD=1850;this.hint('Лучник выпускает стрелу!')}
  else if(kind==='frost'){for(let i=-1;i<=1;i++)make(angle+i*.22,235,9,8,0x8beeff,2100,1800);e.attackCD=2900;this.hint('Ледяной осколок — три снаряда!')}
  else if(kind==='hex'){make(angle,255,12,9,0xc99aff,1900);e.attackCD=2300}
  this.cameras.main.shake(45,.0007);
 }
 explodeBomber(e){
  if(!e.active)return;
  e.bombWarning?.destroy();
  const x=e.x,y=e.y,radius=132,blast=this.add.circle(x,y,radius,0xff7448,.35).setStrokeStyle(5,0xffc28b).setDepth(205);
  this.tweens.add({targets:blast,alpha:0,scale:1.25,duration:320,onComplete:()=>blast.destroy()});
  const d=Phaser.Math.Distance.Between(this.player.x,this.player.y,x,y);
  if(d<radius&&this.invuln<=0){const armor=[0,.25,.45][this.stats.armorIndex]||0,damage=Math.round(26*(1-armor));this.stats.hp=Math.max(0,this.stats.hp-damage);this.invuln=900;this.hint('Взрыв ледяного подрывника! −'+damage);this.updateHud();if(!this.stats.hp){this.stats.hp=35;this.player.setPosition(500,500);this.player.body.reset(500,500)}}
  this.cameras.main.shake(220,.006);e.destroy();this.save();
 }
 updateNorthernEnemy(e,dt){
  if(!e.active)return;
  if(e.frozenUntil>this.time.now){e.body.setVelocity(0,0);return}
  if(e.typeName==='miniBoss'&&this.updateMiniBossAttack(e,dt))return;
  if(e===this.boss&&!this.bossSealOpen){e.body.setVelocity(0,0);return}
  const d=Phaser.Math.Distance.Between(e.x,e.y,this.player.x,this.player.y);
  e.attackCD=Math.max(0,e.attackCD-dt);
  if(e===this.boss){
   this.updateNorthernBossAttack(e,dt);
   if(this.bossAttack)e.body.setVelocity(0,0);
   else if(d<360&&d>110){const a=Math.atan2(this.player.y-e.y,this.player.x-e.x),speed=e.bossPhase===3?96:e.bossPhase===2?76:54;e.body.setVelocity(Math.cos(a)*speed,Math.sin(a)*speed)}
   else e.body.setVelocity(0,0);
   return;
  }
  if(e.typeName==='bomber'){
   if(e.bombFuse>0){
    e.bombFuse-=dt;e.body.setVelocity(0,0);
    if(e.bombWarning?.active){e.bombWarning.setPosition(e.x,e.y);e.bombWarning.setAlpha(.45+Math.sin(this.time.now*.025)*.3)}
    if(e.bombFuse<=0)this.explodeBomber(e);
    return;
   }
   if(d<155&&e.attackCD<=0){e.bombFuse=1050;e.attackCD=4500;e.bombWarning=this.add.circle(e.x,e.y,132,0xff5d42,.12).setStrokeStyle(4,0xff9a70).setDepth(90);this.hint('Подрывник готовится взорваться — отойди!');e.body.setVelocity(0,0);return}
  }
  const ranged=['hexer','archer','frostling'].includes(e.typeName);
  if(ranged&&d<500&&d>155&&e.attackCD<=0){
   if(e.typeName==='hexer')this.fireNorthernShot(e,'hex');
   else if(e.typeName==='archer')this.fireNorthernShot(e,'arrow');
   else this.fireNorthernShot(e,'frost');
  }
  let speed=e.typeName==='miniBoss'?88:e.typeName==='brute'?48:e.typeName==='wraith'?78:e.typeName==='stalker'?66:e.typeName==='bomber'?82:52;
  if(ranged&&d<205)speed=-45;
  if(d<420&&d>70){const angle=Math.atan2(this.player.y-e.y,this.player.x-e.x);e.body.setVelocity(Math.cos(angle)*speed,Math.sin(angle)*speed)}else e.body.setVelocity(0,0);
  if(d<52&&e.attackCD<=0&&this.invuln<=0){
   const raw=e.typeName==='miniBoss'?24:e.typeName==='brute'?15:e.typeName==='wraith'?12:e.typeName==='bomber'?14:9;
   const armor=[0,.25,.45][this.stats.armorIndex]||0;this.stats.hp=Math.max(0,this.stats.hp-Math.max(1,Math.round(raw*(1-armor))));this.invuln=850;e.attackCD=1250;this.hint('Враг ударил тебя!');this.updateHud();
   if(!this.stats.hp){this.stats.hp=35;this.player.setPosition(500,500);this.player.body.reset(500,500);this.hint('Ты очнулся у северного портала.')}
   this.save();
  }
 }
 fireHexerOrb(e){const a=Math.atan2(this.player.y-e.y,this.player.x-e.x),orb=this.add.circle(e.x,e.y-8,9,0xc99aff).setStrokeStyle(3,0xf0dcff).setDepth(200);this.projectiles.push({orb,vx:Math.cos(a)*255,vy:Math.sin(a)*255,life:1900,damage:12});e.attackCD=2300;this.cameras.main.shake(55,.0008)}
 spawnEnemy(x,y,type){
  const color={stalker:0x87909b,wraith:0x73cbe5,brute:0xb67c59,hexer:0xb58bd6,boss:0x8ddcff,miniBoss:0xd66b55,archer:0xd9a45f,frostling:0x79d9ee,bomber:0xd46b55}[type],r=type==='boss'?36:type==='miniBoss'?31:type==='brute'||type==='bomber'?22:17;
  const parts=[this.add.ellipse(0,14,r*1.6,10,0x080b12,.5),this.add.circle(0,-8,r,color).setStrokeStyle(3,0x171d2a),this.add.circle(-7,-12,4,0xffd9a1),this.add.circle(7,-12,4,0xffd9a1)];
  if(type==='brute'){parts.push(this.add.rectangle(-22,-7,13,22,0x76513e).setStrokeStyle(2,0xd19a6c),this.add.rectangle(22,-7,13,22,0x76513e).setStrokeStyle(2,0xd19a6c))}
  if(type==='wraith'){parts.push(this.add.ellipse(0,-7,56,70,0x64d9f4,.12).setStrokeStyle(2,0x9beaff,.55),this.add.triangle(0,22,-18,0,0,28,18,0,0x3e91b0,.85))}
  if(type==='hexer'){parts.push(this.add.rectangle(25,-3,5,55,0x6d4c8f).setStrokeStyle(2,0xd3b1ff),this.add.circle(27,-33,8,0xe6c9ff).setStrokeStyle(2,0xffffff))}
  if(type==='archer'){parts.push(this.add.line(0,-8,-10,-18,15,18,0xd5b17b).setLineWidth(4),this.add.line(0,-8,15,-18,15,18,0xf4d9a1).setLineWidth(2))}
  if(type==='frostling'){parts.push(this.add.triangle(0,-32,-17,0,0,-31,17,0,0x9ef3ff).setStrokeStyle(2,0xe7fcff),this.add.circle(0,-8,26,0x5bcde8,.18).setStrokeStyle(2,0xa8f4ff))}
  if(type==='bomber'){parts.push(this.add.circle(0,-8,26,0xd65c45,.2).setStrokeStyle(3,0xffa27d),this.add.star(0,-8,8,5,13,0xffd0a1).setStrokeStyle(2,0xfff0d7))}
  if(type==='miniBoss'){parts.push(this.add.circle(0,-8,31,0xd66b55,.22).setStrokeStyle(3,0xffbb85),this.add.star(0,-42,5,7,17,0xffd49a).setStrokeStyle(2,0xffefcf))}
  if(type==='boss'){parts.push(this.add.ellipse(0,-45,82,24,0x8ddcff,.08).setStrokeStyle(4,0xb8edff,.9),this.add.triangle(-23,-35,-16,20,0,-13,15,20,0x536d8d),this.add.triangle(23,-35,-15,20,0,-13,16,20,0x536d8d),this.add.star(0,-8,6,7,17,0xe9fbff).setStrokeStyle(2,0x74d9ff),this.add.circle(0,-8,50,0x79cfff,.08).setStrokeStyle(2,0x9fe5ff,.55))}
  const e=this.add.container(x,y,parts).setDepth(y);this.physics.add.existing(e);e.body.setSize(r*1.6,r*1.8);e.body.setCollideWorldBounds(true);e.hp=type==='boss'?520:type==='miniBoss'?280:type==='brute'||type==='bomber'?100:type==='frostling'?58:65;e.maxHp=e.hp;e.typeName=type;e.attackCD=Phaser.Math.Between(250,1100);e.bombFuse=0;if(type==='miniBoss'){e.specialCooldown=900;e.specialState='';e.specialPattern=0}this.enemies.add(e);return e
 }
 castSourceNova(){
  if(this.skillCooldown>0){this.hint('Сфера Истока перезаряжается: '+(this.skillCooldown/1000).toFixed(1)+' сек.');return false}
  this.skillCooldown=8500;
  const radius=190,fx=this.add.circle(this.player.x,this.player.y,radius,0x6cefff,.22).setStrokeStyle(5,0xbaf8ff,.95).setDepth(205);
  this.tweens.add({targets:fx,scale:1.28,alpha:0,duration:480,onComplete:()=>fx.destroy()});
  let hits=0;
  this.enemies.getChildren().slice().forEach(e=>{
   if(!e.active||Phaser.Math.Distance.Between(this.player.x,this.player.y,e.x,e.y)>radius)return;
   if(e===this.boss&&!this.bossSealOpen)return;
   const damage=e===this.boss?18:e.typeName==='miniBoss'?55:38;
   e.hp-=damage;hits++;
   const angle=Math.atan2(e.y-this.player.y,e.x-this.player.x);
   if(e.body)e.body.setVelocity(Math.cos(angle)*280,Math.sin(angle)*280);
   e.frozenUntil=this.time.now+1700;
   const pop=this.add.text(e.x,e.y-42,'-'+damage,{fontSize:16,color:'#aaf7ff',stroke:'#092b3c',strokeThickness:3}).setOrigin(.5).setDepth(210);
   this.tweens.add({targets:pop,y:pop.y-25,alpha:0,duration:500,onComplete:()=>pop.destroy()});
   if(e.hp<=0)this.defeatNorthernEnemy(e);
  });
  this.hint('СФЕРА ИСТОКА! Враги рядом заморожены и отброшены. Попаданий: '+hits);
  this.cameras.main.shake(120,.0025);this.updateHud();this.save();return true;
 }
 defeatNorthernEnemy(e){
  if(!e?.active)return false;
  if(e===this.boss){this.progress.boss=true;this.stats.coins+=250;this.stats.xp+=400;this.boss=null;this.hint('Хранитель пал. Северный Исток пробуждается! +250 монет · +400 опыта.')}
  else{this.stats.coins+=e.typeName==='miniBoss'?120:e.isElite?28:8;this.stats.xp+=e.typeName==='miniBoss'?180:e.isElite?55:18;this.dropLoot(e);this.defeatedCount++;this.checkAssaultWave()}
  e.destroy();this.updateHud();this.save();return true;
 }
 checkAssaultWave(){
  const thresholds=[6,14,22];
  if(this.assaultWave>=3||this.defeatedCount<thresholds[this.assaultWave])return false;
  this.assaultWave++;
  const wave=this.assaultWave;
  const p=this.player;
  const offsets=wave===1?[[260,-180,'stalker'],[-260,-160,'wraith'],[220,210,'archer'],[-220,230,'frostling']]:wave===2?[[300,0,'brute'],[-300,0,'hexer'],[0,300,'bomber'],[0,-300,'wraith'],[240,240,'archer']]:[[320,-220,'brute'],[-320,-220,'hexer'],[320,220,'frostling'],[-320,220,'bomber']];
  offsets.forEach(([dx,dy,type],i)=>{
   const e=this.spawnEnemy(Phaser.Math.Clamp(p.x+dx,120,this.WORLD_W-120),Phaser.Math.Clamp(p.y+dy,120,this.WORLD_H-120),type);
   if(i===0&&wave>=2)this.promoteElite(e);
  });
  if(wave===3){
   const boss=this.spawnEnemy(Phaser.Math.Clamp(p.x+420,150,this.WORLD_W-150),Phaser.Math.Clamp(p.y-360,150,this.WORLD_H-150),'miniBoss');
   boss.hp=280;boss.maxHp=280;boss.isElite=true;boss.setScale(1.35);
   this.hint('ТРЕТЬЯ ВОЛНА! ПЕПЕЛЬНЫЙ РЫЦАРЬ ВЫШЕЛ НА ОХОТУ!');
  }else this.hint('ВОЛНА '+wave+'/3! Враги идут с разных сторон.');
  return true;
 }
 startDodge(){
  if(!this.dodge||this.dodge.cooldown>0||this.dodge.active)return false;
  let x=this.joy.active?this.joy.x:((this.keys.D.isDown||this.keys.RIGHT.isDown?1:0)-(this.keys.A.isDown||this.keys.LEFT.isDown?1:0));
  let y=this.joy.active?this.joy.y:((this.keys.S.isDown||this.keys.DOWN.isDown?1:0)-(this.keys.W.isDown||this.keys.UP.isDown?1:0));
  let len=Math.hypot(x,y);
  if(len<.1){x=this.lastMove?.x??1;y=this.lastMove?.y??0;len=Math.hypot(x,y)||1}
  x/=len;y/=len;
  this.dodge={active:true,remaining:240,cooldown:1250,vx:x*650,vy:y*650};
  this.invuln=Math.max(this.invuln,300);
  this.player.setAlpha(.62);
  this.hint('УКЛОНЕНИЕ!');
  return true;
 }
 bindNativeMultiTouch(){
  const canvas=this.game.canvas;
  this.touchPointers=new Map();
  canvas.style.touchAction='none';
  const point=e=>{
   const r=canvas.getBoundingClientRect();
   return {x:(e.clientX-r.left)*W/r.width,y:(e.clientY-r.top)*H/r.height,id:e.pointerId};
  };
  const release=id=>{
   this.touchPointers.delete(id);
   if(this.joy.id===id){
    this.joy.active=false;this.joy.id=null;this.joy.x=this.joy.y=0;
    this.joyKnob.setPosition(78,708);
   }
  };
  this._nativePointerDown=e=>{
   if(e.pointerType==='mouse'&&e.button!==0)return;
   e.preventDefault();
   const p=point(e);this.touchPointers.set(e.pointerId,p);
   try{canvas.setPointerCapture(e.pointerId)}catch{}
   if(p.x<160&&p.y>610){
    if(!this.joy.active){this.joy.active=true;this.joy.id=e.pointerId;this.setJoy(p)}
   }else if(p.x>365&&p.y>640)this.attack();else if(p.x>135&&p.x<205&&p.y>665)this.castSourceNova();
   else if(p.x>285&&p.x<365&&p.y>650)this.startDodge();
   else if(p.x>205&&p.x<275&&p.y>670)this.interact();
  };
  this._nativePointerMove=e=>{
   if(!this.touchPointers.has(e.pointerId))return;
   e.preventDefault();const p=point(e);this.touchPointers.set(e.pointerId,p);
   if(this.joy.active&&this.joy.id===e.pointerId)this.setJoy(p);
  };
  this._nativePointerUp=e=>{e.preventDefault();release(e.pointerId)};
  this._nativePointerCancel=e=>release(e.pointerId);
  canvas.addEventListener('pointerdown',this._nativePointerDown,{passive:false});
  canvas.addEventListener('pointermove',this._nativePointerMove,{passive:false});
  canvas.addEventListener('pointerup',this._nativePointerUp,{passive:false});
  canvas.addEventListener('pointercancel',this._nativePointerCancel,{passive:false});
  this.events.once('shutdown',()=>{
   canvas.removeEventListener('pointerdown',this._nativePointerDown);
   canvas.removeEventListener('pointermove',this._nativePointerMove);
   canvas.removeEventListener('pointerup',this._nativePointerUp);
   canvas.removeEventListener('pointercancel',this._nativePointerCancel);
  });
 }
 setJoy(p){const dx=p.x-78,dy=p.y-708,len=Math.max(1,Math.hypot(dx,dy)),m=Math.min(34,len);this.joy.x=dx/len*Math.min(1,len/18);this.joy.y=dy/len*Math.min(1,len/18);this.joyKnob.setPosition(78+dx/len*m,708+dy/len*m)}
 hint(t){this.notice.setText(t);this.noticeUntil=this.time.now+3200}
 updateHud(){this.hud.setText('❤ '+this.stats.hp+'/100   Ур. '+this.stats.level+'\n✦ '+this.stats.coins+' мон.\n✧ Осколки '+this.progress.shards.length+'/4 · Лагеря '+this.progress.camps.length+'/3');if(this.bossBarFill){const alive=!!this.boss?.active;this.bossBarFill.setVisible(alive);this.bossBarBack.setVisible(alive);this.bossBarLabel.setVisible(alive);if(alive)this.bossBarFill.width=242*Phaser.Math.Clamp(this.boss.hp/this.boss.maxHp,0,1)}}
 save(){try{const d=JSON.parse(localStorage.getItem(SAVE)||'{}');Object.assign(d,{version:1,currentRegion:'ashen_reach',ashenX:this.player.x,ashenY:this.player.y,hp:this.stats.hp,coins:this.stats.coins,level:this.stats.level,xp:this.stats.xp,attackPower:this.stats.attackPower,ashenShards:this.progress.shards,ashenCamps:this.progress.camps,ashenBoss:this.progress.boss,ashenKills:this.defeatedCount,ashenWave:this.assaultWave,updatedAt:Date.now()});localStorage.setItem(SAVE,JSON.stringify(d))}catch{}}
 toggleRegionMap(){if(this.mapUi){this.mapUi.destroy(true);this.mapUi=null;return}this.mapUi=this.add.container(0,0).setScrollFactor(0).setDepth(250);this.mapUi.add(this.add.rectangle(W/2,H/2,W,H,0x060b16,.94));this.mapUi.add(this.add.text(W/2,90,'КАРТА СЕВЕРНЫХ ПУСТОШЕЙ',{fontSize:19,color:'#e6f3ff'}).setOrigin(.5));const gx=70,gy=190,gw=340,gh=420;this.mapUi.add(this.add.rectangle(W/2,gy+gh/2,gw,gh,0x303a43).setStrokeStyle(2,0x8ba9c0));const pts=[[.1,.08],[.29,.19],[.52,.34],[.76,.51],[.52,.73],[.83,.91]];for(let i=0;i<pts.length-1;i++){const a=pts[i],b=pts[i+1];this.mapUi.add(this.add.line(0,gx+a[0]*gw,gy+a[1]*gh,gx+b[0]*gw,gy+b[1]*gh,0xd1b38c,.8))}[[.29,.19],[.52,.34],[.76,.51],[.52,.73]].forEach((p,i)=>this.mapUi.add(this.add.circle(gx+p[0]*gw,gy+p[1]*gh,7,[0xc47a59,0x72c6c6,0xb7a2dc,0x9ac8ef][i])));const mapPoint=(x,y)=>({x:gx+Phaser.Math.Clamp(x/this.WORLD_W,0,1)*gw,y:gy+Phaser.Math.Clamp(y/this.WORLD_H,0,1)*gh});const px=mapPoint(this.player.x,this.player.y);this.mapUi.add(this.add.circle(px.x,px.y,9,0xffffff).setStrokeStyle(3,0x6bbbe8));this.mapObjectiveMarkers=[];const addObjective=(x,y,color,done,kind)=>{const p=mapPoint(x,y),dot=this.add.circle(p.x,p.y,done?5:8,color,done?.35:.98).setStrokeStyle(2,done?0x9aa8b8:0xffffff,.9);this.mapUi.add(dot);this.mapObjectiveMarkers.push({kind,done,x,y,dot})};[[1500,1300],[2700,2300],[3900,3500],[2700,5000]].forEach((p,i)=>addObjective(p[0],p[1],0x8deaff,this.progress.shards.includes(i),'shard'));[[700,3000],[4500,1700],[4300,4700]].forEach((p,i)=>addObjective(p[0],p[1],0xffd18a,this.progress.camps.includes(i),'camp'));if(!this.progress.boss)addObjective(4300,6250,0xff8d9f,this.progress.boss,'boss');this.mapUi.add(this.add.text(W/2,gy+gh+30,'СВЕТ '+this.progress.shards.length+'/4   КОСТРЫ '+this.progress.camps.length+'/3',{fontSize:12,color:'#e8f2ff'}).setOrigin(.5));this.mapUi.add(this.add.text(W/2,gy+gh+52,'Голубой — осколок · Золотой — лагерь · Красный — Хранитель',{fontSize:9,color:'#b9cadc'}).setOrigin(.5));const close=this.add.text(W/2,gy+gh+85,'ЗАКРЫТЬ',{fontSize:15,color:'#fff',backgroundColor:'#5937a0',padding:10}).setOrigin(.5).setInteractive();close.on('pointerdown',()=>this.toggleRegionMap());this.mapUi.add(close)}
 toggleRegionQuests(){if(this.questUi){this.questUi.destroy(true);this.questUi=null;return}this.questUi=this.add.container(0,0).setScrollFactor(0).setDepth(250);this.questUi.add(this.add.rectangle(W/2,H/2,W,H,0x060b16,.95));this.questUi.add(this.add.rectangle(W/2,H/2,410,460,0x17213a,.99).setStrokeStyle(2,0x7896c8));this.questUi.add(this.add.text(W/2,190,'ЖУРНАЛ · СЕВЕРНЫЕ ПУСТОШИ',{fontSize:17,color:'#eee5ff'}).setOrigin(.5));this.questUi.add(this.add.text(48,250,'ГЛАВНАЯ ЦЕЛЬ',{fontSize:13,color:'#a9cfff'}));this.questUi.add(this.add.text(48,285,(this.progress.boss?'✓ ':'○ ')+'Победить Хранителя Северного Истока\n'+(this.progress.boss?'Исток пробуждён':this.bossSealOpen?'Иди к северным воротам':'Собери 4 осколка и зажги 3 лагеря · печать '+(this.progress.shards.length+'/4 · '+this.progress.camps.length+'/3')),{fontSize:15,color:'#e6edff',lineSpacing:8}));this.questUi.add(this.add.text(48,365,'СОБРАТЬ ПАМЯТЬ',{fontSize:13,color:'#a9cfff'}));this.questUi.add(this.add.text(48,400,'Осколки северного света: '+this.progress.shards.length+'/4\nНаграда за каждый: 25 монет и 45 опыта',{fontSize:14,color:'#e6edff',lineSpacing:7}));this.questUi.add(this.add.text(48,470,'ВОССТАНОВИТЬ ЛАГЕРЯ',{fontSize:13,color:'#a9cfff'}));this.questUi.add(this.add.text(48,505,'Зажжено: '+this.progress.camps.length+'/3\nКаждый лагерь даёт 20 монет и лечение.',{fontSize:14,color:'#e6edff',lineSpacing:7}));const close=this.add.text(W/2,590,'ЗАКРЫТЬ',{fontSize:15,color:'#fff',backgroundColor:'#5937a0',padding:10}).setOrigin(.5).setInteractive();close.on('pointerdown',()=>this.toggleRegionQuests());this.questUi.add(close)}
 collectNorthernShard(s){if(!s?.active||this.progress.shards.includes(s.id))return;const memories=['Пепельная чаща: «Королевские солдаты сожгли лес, когда его корни потянулись к Источнику».','Затонувшие зеркала: «Источник хранит не свет — он хранит память каждого, кто к нему прикоснулся».','Крепость без знамён: «Северный гарнизон отказался участвовать в ритуале. За это король стёр его имя».','Ледяной разлом: «Хранитель запечатал Источник, чтобы остановить ритуал. Но печать стала его тюрьмой».'];this.progress.shards.push(s.id);this.stats.coins+=25;this.stats.xp+=45;s.destroy();this.hint(memories[s.id]+' +25 монет · +45 опыта.');this.checkBossSeal();this.updateHud();this.save()}
 checkBossSeal(){if(this.bossSealOpen||this.progress.shards.length<4||this.progress.camps.length<3)return false;this.bossSealOpen=true;if(this.bossSeal?.active)this.bossSeal.destroy();this.hint('Четыре осколка и три костра соединились. Печать Хранителя разрушена!');this.save();return true}
 interact(){const camp=this.camps.find(p=>!this.progress.camps.includes(p.id)&&Phaser.Math.Distance.Between(this.player.x,this.player.y,p.x,p.y)<95);if(camp){this.progress.camps.push(camp.id);camp.marker?.setFillStyle(0xd7b27c,.38).setStrokeStyle(3,0xffd88a);camp.label?.setText('ЛАГЕРЬ '+(camp.id+1)+' · ЗАЖЖЁН');this.stats.coins+=20;this.stats.hp=Math.min(100,this.stats.hp+18);const campMemories=['Запись дозорного: «Мы жгли костры, чтобы вывести беженцев из Пепельной чащи. Королевские солдаты шли за нами по дыму».','Запись смотрителя: «Зеркала показывают не отражение, а последние мгновения тех, кто исчез у Источника».','Последний приказ гарнизона: «Не открывать ворота королевским людям. Если Источник падёт — север должен помнить правду».'];this.hint(campMemories[camp.id]+' Лагерь восстановлен: +20 монет и лечение.');this.checkBossSeal();this.updateHud();this.save();return}if(Phaser.Math.Distance.Between(this.player.x,this.player.y,500,500)<100){this.save();const d=JSON.parse(localStorage.getItem(SAVE)||'{}');d.currentRegion='first';d.playerX=1300;d.playerY=1645;localStorage.setItem(SAVE,JSON.stringify(d));this.scene.start('game')}}
 startNorthernBossAttack(e){
  if(!e?.active||this.bossAttack||!this.bossSealOpen)return false;
  const phase=e.bossPhase||1;
  const cfg=phase===3?{windup:620,radius:168,damage:42,cooldown:1850,color:0xff7898,label:'РАЗЛОМ ЛЬДА!'}:phase===2?{windup:780,radius:142,damage:32,cooldown:2250,color:0xb68cff,label:'УДАР ИСТОКА!'}:{windup:980,radius:118,damage:25,cooldown:2850,color:0x8ddcff,label:'ТЯЖЁЛЫЙ УДАР!'}; 
  this.bossAttack={x:this.player.x,y:this.player.y,remaining:cfg.windup,total:cfg.windup,radius:cfg.radius,damage:cfg.damage,phase,color:cfg.color,label:cfg.label,graphic:this.add.graphics().setDepth(95),text:this.add.text(this.player.x,this.player.y-cfg.radius-22,cfg.label,{fontSize:15,color:'#fff',backgroundColor:'#241b35',padding:{x:8,y:5},stroke:'#080d18',strokeThickness:3}).setOrigin(.5).setDepth(96)};
  e.attackCD=cfg.cooldown;
  this.hint('Хранитель готовит удар — выйди из светящейся зоны!');
  return true;
 }
 updateNorthernBossAttack(e,dt){
  if(!this.bossAttack){const d=Phaser.Math.Distance.Between(e.x,e.y,this.player.x,this.player.y);if(d<470&&e.attackCD<=0)this.startNorthernBossAttack(e);return}
  const a=this.bossAttack;a.remaining-=dt;
  const pulse=.72+Math.sin(this.time.now*.018)*.16;
  a.graphic.clear();a.graphic.fillStyle(a.color,.16);a.graphic.fillCircle(a.x,a.y,a.radius);a.graphic.lineStyle(5,pulse>0.8?0xffffff:a.color,.95);a.graphic.strokeCircle(a.x,a.y,a.radius);a.graphic.lineStyle(2,a.color,.55);a.graphic.strokeCircle(a.x,a.y,a.radius*Math.max(.12,1-a.remaining/a.total));
  a.text.setPosition(a.x,a.y-a.radius-22);
  if(a.remaining<=0)this.resolveNorthernBossAttack();
 }
 resolveNorthernBossAttack(){
  const a=this.bossAttack;if(!a)return false;
  const distance=Phaser.Math.Distance.Between(this.player.x,this.player.y,a.x,a.y);
  const hit=distance<=a.radius&&this.invuln<=0;
  a.graphic.destroy();a.text.destroy();this.bossAttack=null;
  if(hit){
   const armor=[0,.25,.45][this.stats.armorIndex]||0;
   const damage=Math.max(1,Math.round(a.damage*(1-armor)));
   this.stats.hp=Math.max(0,this.stats.hp-damage);this.invuln=950;
   this.hint('Удар Хранителя попал! −'+damage+' здоровья.');
   this.cameras.main.shake(180,.004);
   if(!this.stats.hp){this.stats.hp=35;this.player.setPosition(500,500);this.player.body.reset(500,500);this.hint('Ты очнулся у северного портала. Здоровье восстановлено до 35.')}
   this.updateHud();this.save();
  }else{
   this.hint('Ты уклонился от атаки Хранителя!');
   this.cameras.main.shake(90,.0015);
  }
  return hit;
 }
 updateNorthernBossPhase(e){const phase=e.hp<=e.maxHp*.3?3:e.hp<=e.maxHp*.65?2:1;if(e.bossPhase===phase)return;e.bossPhase=phase;if(e.list?.[1])e.list[1].setFillStyle(phase===3?0xffb7d1:phase===2?0x8db6dc:0x8ddcff);this.hint(phase===2?'Хранитель пробудился! Вторая фаза — он ускоряется.':'Хранитель раскалывает лёд! Финальная фаза началась.');this.cameras.main.shake(260,.003);this.updateHud()}
 attack(){
  if(this.attackCD>0)return false;
  this.comboStep=this.comboTimer>0?((this.comboStep||0)%3)+1:1;
  this.comboTimer=780;this.attackCD=this.comboStep===3?590:350;
  const multipliers=[1,1.22,1.65],dmg=Math.round((this.stats.attackPower+(this.stats.weaponIndex||0)*8)*multipliers[this.comboStep-1]);
  const reach=this.comboStep===3?128:105,arc=this.lastMove||{x:1,y:0};
  const slash=this.add.arc(this.player.x,this.player.y-12,reach*.72,-65,65,false,0x9feaff,.12).setStrokeStyle(this.comboStep===3?6:3,this.comboStep===3?0xffd36d:0x9feaff,.95).setDepth(205);
  slash.rotation=Math.atan2(arc.y,arc.x);
  this.tweens.add({targets:slash,alpha:0,scaleX:1.35,scaleY:1.35,duration:260,onComplete:()=>slash.destroy()});
  let hits=0;
  this.enemies.getChildren().slice().forEach(e=>{
   if(!e.active)return;
   const dx=e.x-this.player.x,dy=e.y-this.player.y,distance=Math.hypot(dx,dy);
   if(distance>reach)return;
   const facing=(dx*arc.x+dy*arc.y)/(distance||1);
   if(facing<-.25)return;
   if(e===this.boss&&!this.bossSealOpen){this.hint('Хранитель защищён печатью. Собери 4 осколка и зажги 3 лагеря.');return}
   e.hp-=dmg;hits++;
   const angle=Math.atan2(dy,dx),push=this.comboStep===3?420:150;
   if(e.body)e.body.setVelocity(Math.cos(angle)*push,Math.sin(angle)*push);
   if(e===this.boss)this.updateNorthernBossPhase(e);
   const t=this.add.text(e.x,e.y-40,'-'+dmg,{fontSize:this.comboStep===3?20:15,color:this.comboStep===3?'#ffe08a':'#fff0d0',stroke:'#18202c',strokeThickness:3}).setOrigin(.5).setDepth(210);
   this.tweens.add({targets:t,y:t.y-30,alpha:0,duration:440,onComplete:()=>t.destroy()});
   if(e.hp<=0)this.defeatNorthernEnemy(e);
  });
  this.hint('КОМБО '+this.comboStep+'/3'+(this.comboStep===3?' · СИЛЬНЫЙ УДАР':'')+(hits?' · попаданий: '+hits:''));
  this.updateHud();this.save();return true;
 }
 updateMiniBossAttack(e,dt){
  e.specialCooldown=Math.max(0,(e.specialCooldown||0)-dt);
  if(e.specialState==='slam'){
   e.specialTimer-=dt;e.body.setVelocity(0,0);
   e.specialMark?.setAlpha(.35+Math.abs(Math.sin(this.time.now*.025))*.5);
   if(e.specialTimer<=0){
    e.specialMark?.destroy();e.specialMark=null;
    const d=Phaser.Math.Distance.Between(this.player.x,this.player.y,e.specialX,e.specialY);
    const blast=this.add.circle(e.specialX,e.specialY,145,0xff784d,.35).setStrokeStyle(5,0xffc08d).setDepth(205);
    this.tweens.add({targets:blast,alpha:0,scale:1.35,duration:320,onComplete:()=>blast.destroy()});
    if(d<145&&this.invuln<=0)this.damagePlayer(28,'Удар Пепельного рыцаря!');
    this.cameras.main.shake(180,.005);e.specialState='';e.specialCooldown=1700;
   }
   return true;
  }
  if(e.specialState==='dash'){
   e.specialTimer-=dt;e.body.setVelocity(e.specialVX,e.specialVY);
   if(e.specialTimer<=0){
    e.body.setVelocity(0,0);
    if(Phaser.Math.Distance.Between(this.player.x,this.player.y,e.x,e.y)<100&&this.invuln<=0)this.damagePlayer(23,'Рывок Пепельного рыцаря!');
    e.specialState='';e.specialCooldown=2100;
   }
   return true;
  }
  if(e.specialState==='fan'){
   e.specialTimer-=dt;e.body.setVelocity(0,0);
   if(e.specialTimer<=0){
    const base=Math.atan2(this.player.y-e.y,this.player.x-e.x);
    [-.3,0,.3].forEach(offset=>this.fireMiniBossBolt(e,base+offset));
    e.specialState='';e.specialCooldown=1900;
   }
   return true;
  }
  if(e.specialCooldown<=0){
   const roll=(e.specialPattern||0)%3;e.specialPattern=(roll+1)%3;
   if(roll===0){
    e.specialState='slam';e.specialTimer=780;e.specialX=this.player.x;e.specialY=this.player.y;
    e.specialMark=this.add.circle(e.specialX,e.specialY,145,0xff5d42,.16).setStrokeStyle(4,0xff9a70).setDepth(100);
    this.hint('ПЕПЕЛЬНЫЙ РЫЦАРЬ: УДАР ПО ЗЕМЛЕ! ВЫЙДИ ИЗ КРУГА!');
   }else if(roll===1){
    const angle=Math.atan2(this.player.y-e.y,this.player.x-e.x);
    e.specialState='dash';e.specialTimer=520;e.specialVX=Math.cos(angle)*570;e.specialVY=Math.sin(angle)*570;
    this.hint('ПЕПЕЛЬНЫЙ РЫЦАРЬ ГОТОВИТ РЫВОК! УКЛОНИСЬ!');
   }else{
    e.specialState='fan';e.specialTimer=520;
    this.hint('ПЕПЕЛЬНЫЙ РЫЦАРЬ СОБИРАЕТ ТРИ ОГНЕННЫХ СНАРЯДА!');
   }
   return true;
  }
  return false;
 }
 fireMiniBossBolt(e,angle){
  const orb=this.add.circle(e.x,e.y-12,10,0xff9b63).setStrokeStyle(3,0xffe0b4).setDepth(205);
  this.projectiles.push({orb,vx:Math.cos(angle)*290,vy:Math.sin(angle)*290,life:1800,damage:16,kind:'ash'});
 }
 damagePlayer(raw,message){
  if(this.invuln>0)return false;
  const armor=[0,.25,.45][this.stats.armorIndex]||0,damage=Math.max(1,Math.round(raw*(1-armor)));
  this.stats.hp=Math.max(0,this.stats.hp-damage);this.invuln=850;this.hint(message+' −'+damage+' здоровья');this.updateHud();
  if(!this.stats.hp){this.stats.hp=35;this.player.setPosition(500,500);this.player.body.reset(500,500);this.hint('Ты очнулся у северного портала.')}
  this.save();return true;
 }
 update(t,dt){this.comboTimer=Math.max(0,(this.comboTimer||0)-dt);this.skillCooldown=Math.max(0,this.skillCooldown-dt);this.attackCD=Math.max(0,this.attackCD-dt);this.invuln=Math.max(0,this.invuln-dt);this.saveTimer+=dt;if(this.saveTimer>6000){this.saveTimer=0;this.save()}let x=(this.keys.D.isDown||this.keys.RIGHT.isDown?1:0)-(this.keys.A.isDown||this.keys.LEFT.isDown?1:0),y=(this.keys.S.isDown||this.keys.DOWN.isDown?1:0)-(this.keys.W.isDown||this.keys.UP.isDown?1:0);if(this.joy.active){x=this.joy.x;y=this.joy.y}const len=Math.hypot(x,y);if(len>.05){x/=Math.max(1,len);y/=Math.max(1,len);this.lastMove={x,y}}if(this.dodge.cooldown>0)this.dodge.cooldown=Math.max(0,this.dodge.cooldown-dt);if(this.dodge.active){this.dodge.remaining-=dt;this.player.body.setVelocity(this.dodge.vx,this.dodge.vy);if(this.dodge.remaining<=0){this.dodge.active=false;this.player.setAlpha(1)}}else if(len>.05){const slowed=(this.slowUntil&&this.time.now<this.slowUntil)?0.55:1;this.player.body.setVelocity(x*220*slowed,y*220*slowed)}else this.player.body.setVelocity(0,0);
  const px=this.player.x,py=this.player.y;for(const o of this.obstacles.getChildren()){if(o.active&&Math.abs(px-o.x)<28&&Math.abs(py-o.y)<30){this.player.body.setVelocity(0,0);this.player.setPosition(px-x*5,py-y*5);this.player.body.reset(this.player.x,this.player.y);break}}
  this.enemies.getChildren().forEach(e=>this.updateNorthernEnemy(e,dt));this.updateRuneTraps(dt);this.updateLoot();
  this.projectiles=this.projectiles.filter(p=>{if(!p.orb.active)return false;p.life-=dt;p.orb.x+=p.vx*dt/1000;p.orb.y+=p.vy*dt/1000;if(p.life<=0){p.orb.destroy();return false}if(Phaser.Math.Distance.Between(this.player.x,this.player.y,p.orb.x,p.orb.y)<25&&this.invuln<=0){const armor=[0,.25,.45][this.stats.armorIndex]||0;this.stats.hp=Math.max(0,this.stats.hp-Math.max(1,Math.round(p.damage*(1-armor))));this.invuln=850;p.orb.destroy();if(p.slow)this.slowUntil=this.time.now+p.slow;this.hint(p.kind==='arrow'?'Стрела лучника попала!':p.kind==='frost'?'Ледяные осколки замедлили тебя!':p.kind==='ash'?'Огненный снаряд Пепельного рыцаря попал!':'Снаряд заклинателя попал!');this.updateHud();if(!this.stats.hp){this.stats.hp=35;this.player.setPosition(500,500);this.player.body.reset(500,500);this.hint('Ты очнулся у портала. Здоровье восстановлено до 35.')}this.save();return false}return true});
  this.shards.forEach(s=>{if(s.active&&Phaser.Math.Distance.Between(this.player.x,this.player.y,s.x,s.y)<48)this.collectNorthernShard(s)});if(this.noticeUntil&&this.time.now>this.noticeUntil)this.notice.setText('');if(Phaser.Math.Distance.Between(this.player.x,this.player.y,4300,6250)<210&&!this.progress.boss)this.hint('ХРАНИТЕЛЬ СЕВЕРНОГО ИСТОКА · ПОБЕДИ ЕГО');
 }
}
class IsoPreview extends Phaser.Scene{
  constructor(){super('iso')}
  project(x,y){return {x:768+(x-y)*32,y:72+(x+y)*16}}
  create(){
    this.cameras.main.setBackgroundColor('#101b27');
    this.mapSize=24;this.heights=[];this.blocks=[];
    for(let x=0;x<this.mapSize;x++){this.heights[x]=[];for(let y=0;y<this.mapSize;y++){
      const n=Math.sin(x*.31)+Math.cos(y*.27)+Math.sin((x+y)*.14);
      this.heights[x][y]=Phaser.Math.Clamp(Math.floor((n+2)*.72),0,3);
    }}
    const ground=this.add.graphics().setDepth(0);
    for(let sum=0;sum<this.mapSize*2-1;sum++)for(let x=0;x<this.mapSize;x++){
      const y=sum-x;if(y<0||y>=this.mapSize)continue;
      const p=this.project(x,y),h=this.heights[x][y],lift=h*12;
      const top=p.y-lift;
      if(h>0){
        ground.fillStyle(0x584638,1);
        ground.fillPoints([{x:p.x-32,y:top+16},{x:p.x,y:top+32},{x:p.x,y:top+32+lift},{x:p.x-32,y:top+16+lift}],true);
        ground.fillStyle(0x40372f,1);
        ground.fillPoints([{x:p.x,y:top+32},{x:p.x+32,y:top+16},{x:p.x+32,y:top+16+lift},{x:p.x,y:top+32+lift}],true);
      }
      const shade=Phaser.Math.Clamp(115-h*13,65,125);
      ground.fillStyle(Phaser.Display.Color.GetColor(45,shade,62+h*5),1);
      ground.fillPoints([{x:p.x,y:top},{x:p.x+32,y:top+16},{x:p.x,y:top+32},{x:p.x-32,y:top+16}],true);
      ground.lineStyle(1,0xc0d5b3,.14);
      ground.strokePoints([{x:p.x,y:top},{x:p.x+32,y:top+16},{x:p.x,y:top+32},{x:p.x-32,y:top+16}],true);
    }
    const rng=new Phaser.Math.RandomDataGenerator(['echo-iso-preview']);
    for(let i=0;i<34;i++){
      const x=rng.between(2,21),y=rng.between(2,21);
      if(Math.abs(x-12)+Math.abs(y-12)<4)continue;
      if(this.blocks.some(b=>b.x===x&&b.y===y))continue;
      this.blocks.push({x,y});
      const p=this.project(x,y),lift=this.heights[x][y]*12;
      const tree=this.add.container(p.x,p.y-lift);
      tree.add(this.add.ellipse(0,8,35,12,0x050a10,.45));
      tree.add(this.add.rectangle(0,-5,9,24,0x68452f).setStrokeStyle(1,0x30271f));
      tree.add(this.add.ellipse(0,-29,42,36,0x214d3b).setStrokeStyle(2,0x64805a));
      tree.add(this.add.ellipse(-8,-38,22,18,0x3e7350));
      tree.add(this.add.ellipse(9,-25,19,17,0x183e32));
      tree.setDepth(p.y+80);
    }
    this.hero=this.add.container(0,0);
    this.hero.add(this.add.ellipse(0,13,28,10,0x050914,.5));
    this.hero.add(this.add.rectangle(0,0,18,23,0x344f91).setStrokeStyle(2,0x11182a));
    this.hero.add(this.add.circle(0,-17,9,0xf0c7ad).setStrokeStyle(2,0x20283e));
    this.hero.add(this.add.rectangle(-5,15,6,9,0x252b42));
    this.hero.add(this.add.rectangle(5,15,6,9,0x252b42));
    this.wx=12;this.wy=12;this.isoAnim=0;this.speed=3.1;this.keys=this.input.keyboard.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT');
    this.cameras.main.setBounds(0,0,1536,920);this.cameras.main.startFollow(this.hero,true,.12,.12);
    this.joy={active:false,x:0,y:0,pointerId:null};
    this.joyBase=this.add.circle(76,H-95,43,0x0b1425,.62).setStrokeStyle(2,0x8fa9c8,.7).setScrollFactor(0).setDepth(100);
    this.joyKnob=this.add.circle(76,H-95,17,0x9ab8e8,.8).setScrollFactor(0).setDepth(101);
    this.input.on('pointerdown',p=>{if(p.y>H-175&&p.x<170){this.joy.active=true;this.joy.pointerId=p.id;this.updateJoy(p)}});
    this.input.on('pointermove',p=>{if(this.joy.active&&p.id===this.joy.pointerId)this.updateJoy(p)});
    const stopJoy=p=>{if(this.joy.active&&p.id===this.joy.pointerId){this.joy.active=false;this.joy.x=0;this.joy.y=0;this.joyKnob.setPosition(76,H-95)}};
    this.input.on('pointerup',stopJoy);this.input.on('pointerupoutside',stopJoy);
    this.add.text(W-14,18,'← НАЗАД',{fontSize:13,color:'#fff',backgroundColor:'#26334f',padding:9}).setOrigin(1,0).setScrollFactor(0).setDepth(110).setInteractive().on('pointerdown',()=>this.scene.start('menu'));
    this.add.text(W/2,20,'ИЗОМЕТРИЧЕСКАЯ ПРОБА',{fontSize:13,color:'#e2edff',backgroundColor:'#142438',padding:7}).setOrigin(.5,0).setScrollFactor(0).setDepth(110);
    this.add.text(W/2,H-28,'WASD / стрелки · джойстик слева',{fontSize:11,color:'#d9e7fa',backgroundColor:'#142438',padding:5}).setOrigin(.5).setScrollFactor(0).setDepth(110);
    this.hp=100;this.maxHp=100;this.kills=0;this.attackCooldown=0;this.hitFlash=0;this.combatTime=0;
    this.enemies=[];this.fx=[];this.damageLabels=[];
    this.spawnSlimes(7);
    this.hpLabel=this.add.text(18,18,'ЗДОРОВЬЕ  100 / 100',{fontSize:13,color:'#fff',backgroundColor:'#172235',padding:{x:10,y:7}}).setScrollFactor(0).setDepth(120);
    this.killLabel=this.add.text(18,52,'ПОБЕЖДЕНО: 0',{fontSize:12,color:'#d5e5f7',backgroundColor:'#172235',padding:{x:10,y:6}}).setScrollFactor(0).setDepth(120);
    this.attackButton=this.add.circle(W-78,H-92,37,0x8d3c42,.92).setStrokeStyle(3,0xffc2a8).setScrollFactor(0).setDepth(120).setInteractive();
    this.attackText=this.add.text(W-78,H-92,'УДАР',{fontSize:11,color:'#fff',fontStyle:'bold'}).setOrigin(.5).setScrollFactor(0).setDepth(121);
    this.attackButton.on('pointerdown',()=>this.attack());
    this.input.keyboard.on('keydown-SPACE',()=>this.attack());
    this.placeHero();
  }
  spawnSlimes(count){
    const rng=new Phaser.Math.RandomDataGenerator(['echo-iso-slimes']);
    for(let i=0;i<count;i++){
      let x=Phaser.Math.Clamp(Phaser.Math.Between(2,21),2,21),y=Phaser.Math.Clamp(Phaser.Math.Between(2,21),2,21);
      if(Math.hypot(x-this.wx,y-this.wy)<4){x=i%2?4:20;y=i%2?19:4}
      if(this.blocks.some(b=>Math.hypot(b.x-x,b.y-y)<1.1)){x=3+(i*3)%17;y=4+(i*5)%16}
      const p=this.project(x,y),lift=this.heights[x][y]*12;
      const body=this.add.container(p.x,p.y-lift);
      body.add(this.add.ellipse(0,8,35,11,0x050914,.5));
      body.add(this.add.ellipse(0,-5,29,23,0x66c58b).setStrokeStyle(2,0xb4f2c2));
      body.add(this.add.ellipse(-7,-11,8,5,0xa5f3c1,.75));
      body.add(this.add.circle(-5,-5,2.4,0x142a2a));body.add(this.add.circle(6,-5,2.4,0x142a2a));
      body.setDepth(p.y+70);
      this.enemies.push({x,y,hp:40,maxHp:40,speed:.58,attackCd:0,body,alive:true,hit:0});
    }
  }
  attack(){
    if(this.attackCooldown>0)return;
    this.attackCooldown=420;
    this.hero.setScale(1.16,0.9);
    this.tweens.add({targets:this.hero,scaleX:1,scaleY:1,duration:130,ease:'Back.Out'});
    let hit=false;
    for(const e of this.enemies){
      if(!e.alive)continue;
      const d=Math.hypot(e.x-this.wx,e.y-this.wy);
      if(d<1.65){
        e.hp-=25;e.hit=150;hit=true;
        const p=this.project(e.x,e.y);
        const label=this.add.text(p.x,p.y-45,'-25',{fontSize:17,color:'#ffe0a6',fontStyle:'bold',stroke:'#34221d',strokeThickness:3}).setOrigin(.5).setDepth(500);
        this.damageLabels.push({obj:label,life:850});
        for(let i=0;i<7;i++){const a=Math.random()*Math.PI*2,v=25+Math.random()*65;const dot=this.add.circle(p.x,p.y-12,2+Math.random()*3,0x9be9bd).setDepth(510);this.fx.push({obj:dot,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:420})}
        if(e.hp<=0){e.alive=false;e.body.destroy();this.kills++;this.killLabel.setText('ПОБЕЖДЕНО: '+this.kills)}
      }
    }
    if(hit)this.cameras.main.shake(90,.0025);
  }
  updateJoy(p){const dx=p.x-76,dy=p.y-(H-95),len=Math.max(1,Math.hypot(dx,dy)),m=Math.min(35,len);this.joy.x=dx/len*Math.min(1,len/18);this.joy.y=dy/len*Math.min(1,len/18);this.joyKnob.setPosition(76+dx/len*m,H-95+dy/len*m)}
  placeHero(){const p=this.project(this.wx,this.wy);const ix=Phaser.Math.Clamp(Math.floor(this.wx),0,this.mapSize-1),iy=Phaser.Math.Clamp(Math.floor(this.wy),0,this.mapSize-1);this.hero.setPosition(p.x,p.y-this.heights[ix][iy]*12-3);this.hero.setDepth(p.y+80)}
  update(t,dt){
    const k=this.keys;let dx=(k.D.isDown||k.RIGHT.isDown?1:0)-(k.A.isDown||k.LEFT.isDown?1:0),dy=(k.S.isDown||k.DOWN.isDown?1:0)-(k.W.isDown||k.UP.isDown?1:0);
    if(this.joy.active){dx=this.joy.x;dy=this.joy.y}
    const len=Math.hypot(dx,dy);if(len>.08){dx/=Math.max(1,len);dy/=Math.max(1,len);const nx=Phaser.Math.Clamp(this.wx+dx*this.speed*dt/1000,.7,22.3),ny=Phaser.Math.Clamp(this.wy+dy*this.speed*dt/1000,.7,22.3);
      const ix=Math.floor(nx),iy=Math.floor(ny),ox=Math.floor(this.wx),oy=Math.floor(this.wy);
      const blocked=this.blocks.some(b=>Math.hypot(b.x-nx,b.y-ny)<.72);
      if(!blocked&&Math.abs(this.heights[ix][iy]-this.heights[ox][oy])<=1){this.wx=nx;this.wy=ny;this.isoAnim+=dt*.012}
    }
    this.attackCooldown=Math.max(0,this.attackCooldown-dt);
    this.combatTime+=dt;
    for(const e of this.enemies){
      if(!e.alive)continue;
      e.hit=Math.max(0,e.hit-dt);
      const dx=this.wx-e.x,dy=this.wy-e.y,d=Math.hypot(dx,dy);
      if(d>0.72&&d<8){const nx=e.x+dx/d*e.speed*dt/1000,ny=e.y+dy/d*e.speed*dt/1000;
        const ix=Phaser.Math.Clamp(Math.floor(nx),0,this.mapSize-1),iy=Phaser.Math.Clamp(Math.floor(ny),0,this.mapSize-1);
        if(!this.blocks.some(b=>Math.hypot(b.x-nx,b.y-ny)<.72)&&Math.abs(this.heights[ix][iy]-this.heights[Math.floor(e.x)][Math.floor(e.y)])<=1){e.x=nx;e.y=ny}
      }
      const p=this.project(e.x,e.y),ix=Phaser.Math.Clamp(Math.floor(e.x),0,this.mapSize-1),iy=Phaser.Math.Clamp(Math.floor(e.y),0,this.mapSize-1);
      e.body.setPosition(p.x,p.y-this.heights[ix][iy]*12);
      e.body.setDepth(p.y+70);
      e.body.setScale(1+Math.sin(this.combatTime*5+e.x)*.06,1-Math.sin(this.combatTime*5+e.y)*.05);
      e.body.setAlpha(e.hit>0?.68:1);
    }
    for(const fx of this.fx){fx.life-=dt;fx.obj.x+=fx.vx*dt/1000;fx.obj.y+=fx.vy*dt/1000;fx.obj.setAlpha(Math.max(0,fx.life/420))}
    this.fx=this.fx.filter(fx=>{if(fx.life<=0){fx.obj.destroy();return false}return true});
    for(const d of this.damageLabels){d.life-=dt;d.obj.y-=dt*.035;d.obj.setAlpha(Math.max(0,d.life/850))}
    this.damageLabels=this.damageLabels.filter(d=>{if(d.life<=0){d.obj.destroy();return false}return true});
    this.hpLabel.setText('ЗДОРОВЬЕ  '+this.hp+' / '+this.maxHp);
    this.placeHero();
  }
}

const game = new Phaser.Game({type:Phaser.AUTO,parent:'game',width:W,height:H,backgroundColor:'#090d20',physics:{default:'arcade',arcade:{debug:false}},scale:{mode:Phaser.Scale.FIT,autoCenter:Phaser.Scale.CENTER_BOTH},scene:[Menu,Intro,Game,AshenReach,IsoPreview]});

// Test-only controls are exposed only when the page is opened with ?test=1.
if (new URLSearchParams(location.search).has('test')) {
  window.__ECHO_TEST__ = {
    game,
    startAshen() { if (game.scene.isActive('menu')) game.scene.stop('menu'); if (game.scene.isActive('game')) game.scene.stop('game'); if (game.scene.isActive('ashen')) game.scene.stop('ashen'); game.scene.start('ashen'); },
    ashenScene() { return game.scene.getScene('ashen'); },
    ashenState() { const s=game.scene.getScene('ashen'); return {active:!!s?.scene?.isActive(),worldW:s?.WORLD_W,worldH:s?.WORLD_H,enemies:s?.enemies?.getChildren().filter(e=>e.active).length,shards:s?.shards?.length||0,camps:s?.camps?.length||0}; },
    startIsoPreview() { if (game.scene.isActive('menu')) game.scene.stop('menu'); if (game.scene.isActive('intro')) game.scene.stop('intro'); if (game.scene.isActive('game')) game.scene.stop('game'); game.scene.start('iso'); },
    startGame() {
      // Deterministic test entry: bypass menu/intro transitions and start gameplay directly.
      if (game.scene.isActive('menu')) game.scene.stop('menu');
      if (game.scene.isActive('intro')) game.scene.stop('intro');
      if (game.scene.isActive('game')) game.scene.stop('game');
      game.scene.start('game');
    },
    state() {
      const s = game.scene.getScene('game');
      if (!s?.scene?.isActive()) return { active: false, scene: game.scene.getScenes(true).map(x => x.scene.key) };
      return {
        active: true, hp: s.hp, coins: s.coins, level: s.level, kills: s.kills,
        player: { x: s.player.x, y: s.player.y },
        enemies: s.enemies.getChildren().filter(e => e.active).length,
        bossHp: s.boss?.active ? s.boss.hp : 0,
        paused: s.pausedGame, ended: s.ended
      };
    },
    isoScene() { return game.scene.getScene('iso'); },
    scene() { return game.scene.getScene('game'); },
    movePlayer(x, y) {
      const s = game.scene.getScene('game');
      if (!s?.scene?.isActive()) throw new Error('Game scene is not active');
      s.player.setPosition(x, y);
      s.player.body.reset(x, y);
    }
  };
}
