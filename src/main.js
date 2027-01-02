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
      cont.on('pointerdown',()=>this.scene.start('game'));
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
    this.enemies=this.physics.add.group();this.events.once('shutdown',()=>this.enemies?.getChildren().forEach(e=>this.clearShadowHunterEffects(e)));
    [[390,430,'stalker'],[570,570,'brute'],[450,760,'wraith'],[620,900,'hexer'],[420,1030,'brute'],[930,1230,'shadow']].forEach(([x,y,type],i)=>this.spawn(x,y,i===4?55:30,false,type));
    this.boss=this.spawn(720,1810,240,true,'boss');
    // Expanded outer grounds: two optional exploration routes beyond the old clearing.
    [[1080,330,'stalker'],[1240,520,'wraith'],[1080,880,'brute'],[1260,1120,'hexer'],[1080,1450,'wraith'],[420,1510,'stalker'],[900,1580,'brute']].forEach(([x,y,type],i)=>this.spawn(x,y,i===2?65:42,false,type));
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
    this.coins=0;this.emeralds=0;this.diamonds=0;this.currencyDrops=[];this.hp=100;this.stamina=100;this.maxStamina=100;this.collectedShards=[];this.npcTruthKnown=false;this.npcNearby=false;this.cacheOpened=false;this.cacheNearby=false;this.guardianDefeated=false;this.reliquaryOpened=false;this.reliquaryNearby=false;this.puzzleStep=0;this.vaultOpened=false;this.runeNearby=-1;this.level=1;this.xp=0;this.skillPoints=0;this.weaponMastery=0;this.lightMastery=0;this.heavyMastery=0;this.attackPower=28;this.diamondRuneOwned=false;this.kills=0;this.weaponIndex=0;this.armorIndex=0;this.weaponOwned=[0];this.armorOwned=[0];this.questClaimed=false;this.skillCD=0;this.attackCD=0;this.heavyAttackCD=0;this.blockHeld=false;this.blockSource=null;this.blockStartedAt=0;this.parryCount=0;this.comboStage=0;this.comboTimer=0;this.invuln=0;this.dashCD=0;this.noticeTime=0;this.ended=false;this.combatImpactCount=0;this.dashAfterimageCount=0;this.meleeTelegraphCount=0;
    try{const s=JSON.parse(localStorage.getItem(SAVE)||'null');if(s&&s.version===1){this.hp=Phaser.Math.Clamp(Number(s.hp)||100,1,100);this.stamina=Phaser.Math.Clamp(Number(s.stamina??100),0,100);this.coins=Math.max(0,Math.floor(Number(s.coins)||0));this.emeralds=Math.max(0,Math.floor(Number(s.emeralds)||0));this.diamonds=Math.max(0,Math.floor(Number(s.diamonds)||0));this.collectedShards=Array.isArray(s.collectedShards)?s.collectedShards.filter(n=>Number.isInteger(n)&&n>=0&&n<4):[];this.level=Math.max(1,Math.floor(Number(s.level)||1));this.xp=Math.max(0,Math.floor(Number(s.xp)||0));this.skillPoints=Math.max(0,Math.floor(Number(s.skillPoints)||0));this.weaponMastery=Phaser.Math.Clamp(Math.floor(Number(s.weaponMastery)||0),0,3);this.lightMastery=Phaser.Math.Clamp(Math.floor(Number(s.lightMastery)||0),0,3);this.heavyMastery=Phaser.Math.Clamp(Math.floor(Number(s.heavyMastery)||0),0,3);this.attackPower=Math.max(28,Math.floor(Number(s.attackPower)||28));this.diamondRuneOwned=!!s.diamondRuneOwned;this.kills=Math.max(0,Math.floor(Number(s.kills)||0));this.weaponIndex=Phaser.Math.Clamp(Math.floor(Number(s.weaponIndex)||0),0,2);this.armorIndex=Phaser.Math.Clamp(Math.floor(Number(s.armorIndex)||0),0,2);this.weaponOwned=Array.isArray(s.weaponOwned)?[0,1,2].filter(n=>s.weaponOwned.includes(n)):[0];this.armorOwned=Array.isArray(s.armorOwned)?[0,1,2].filter(n=>s.armorOwned.includes(n)):[0];if(!this.weaponOwned.includes(this.weaponIndex))this.weaponIndex=0;if(!this.armorOwned.includes(this.armorIndex))this.armorIndex=0;this.questClaimed=!!s.questClaimed;this.npcTruthKnown=!!s.npcTruthKnown;this.cacheOpened=!!s.cacheOpened;this.guardianDefeated=!!s.guardianDefeated;this.reliquaryOpened=!!s.reliquaryOpened;this.puzzleStep=Phaser.Math.Clamp(Math.floor(Number(s.puzzleStep)||0),0,3);this.vaultOpened=!!s.vaultOpened;this.playerX=Phaser.Math.Clamp(Number(s.playerX)||480,30,1410);this.playerY=Phaser.Math.Clamp(Number(s.playerY)||170,30,1890)}}catch{localStorage.removeItem(SAVE)}
     if(Number.isFinite(this.playerX)&&Number.isFinite(this.playerY)){this.player.setPosition(this.playerX,this.playerY);this.player.body.reset(this.playerX,this.playerY)}if(this.guardianDefeated&&this.guardian?.active)this.guardian.destroy();if(this.puzzleStep===3||this.vaultOpened){this.secretDoor.destroy();this.obstacles.remove(this.secretDoor)}if(this.vaultOpened){this.vaultChest.list[1].setFillStyle(0x45352b);this.vaultChest.list[2].setVisible(false)}this.puzzleRunes.forEach((r,i)=>{if(i<this.puzzleStep){r.base.list[1].setFillStyle(0x356b63);r.base.list[2].setFillStyle(0x8be6c5);r.base.list[3].setColor('#e1fff0')}});if(this.reliquaryOpened){this.reliquary.list[2].setVisible(false);this.reliquary.list[0].setFillStyle(0x34313e)}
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
    this.add.circle(W-245,H-55,25,0x6a3b85,.92).setStrokeStyle(2,0xe0baff).setScrollFactor(0).setDepth(20).setInteractive().on('pointerdown',()=>this.useSkill());
    this.add.text(W-245,H-55,'✧',{fontSize:23}).setOrigin(.5).setScrollFactor(0).setDepth(22);
    this.add.circle(W-245,H-130,25,0x76502d,.94).setStrokeStyle(2,0xffcf88).setScrollFactor(0).setDepth(20).setInteractive().on('pointerdown',()=>this.heavyAttack());
    this.add.text(W-245,H-130,'✹',{fontSize:23,color:'#ffe0a6'}).setOrigin(.5).setScrollFactor(0).setDepth(22);
    const blockButton=this.add.circle(W-155,H-130,25,0x315c67,.94).setStrokeStyle(2,0xa7e8e8).setScrollFactor(0).setDepth(20).setInteractive();blockButton.on('pointerdown',()=>this.beginBlock('touch'));blockButton.on('pointerup',()=>this.endBlock('touch'));blockButton.on('pointerout',()=>this.endBlock('touch'));
    this.add.text(W-155,H-130,'◈',{fontSize:22,color:'#d8ffff'}).setOrigin(.5).setScrollFactor(0).setDepth(22);
    this.input.on('pointerdown',p=>{if(p.x<160&&p.y>H-190){this.joy.active=true;this.joy.id=p.id;this.setJoy(p)}else if(p.x>W-125&&p.y>H-150)this.attack();else if(p.x>W-200&&p.x<W-110&&p.y>H-100)this.dash()});
    this.input.on('pointermove',p=>{if(this.joy.active&&p.id===this.joy.id)this.setJoy(p)});
    const release=p=>{if(p.id===this.joy.id){this.joy.active=false;this.joy.x=this.joy.y=0;this.jk.setPosition(78,H-92)}};
    this.input.on('pointerup',release);this.input.on('pointerupoutside',release);this.input.on('pointerup',()=>{if(this.blockSource==='touch')this.endBlock('touch')});this.input.on('pointerupoutside',()=>{if(this.blockSource==='touch')this.endBlock('touch')});
    this.keys=this.input.keyboard.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT,SPACE,ESC,F,Q');
    this.hud=this.add.text(14,12,'',{fontSize:14,color:'#fff',stroke:'#07101e',strokeThickness:4, lineSpacing:3, wordWrap:{width:245}}).setScrollFactor(0).setDepth(30);
    this.notice=this.add.text(W/2,H-160,'',{fontSize:14,color:'#fff2bf',align:'center',wordWrap:{width:360},stroke:'#151022',strokeThickness:4}).setScrollFactor(0).setOrigin(.5).setDepth(30);
    this.bossLabel=this.add.text(W/2,65,'СТРАЖ ПЕПЛА',{fontSize:15,color:'#f4d8ff'}).setOrigin(.5).setScrollFactor(0).setDepth(30).setVisible(false);
    this.autosaveCD=0;this.hudUpdate();this.hint('Найди осколки света и доберись до Стража Пепла.');
    this.input.keyboard.on('keydown-SPACE',()=>this.attack());this.input.keyboard.on('keydown-F',()=>this.heavyAttack());this.input.keyboard.on('keydown-Q',()=>this.beginBlock('keyboard'));this.input.keyboard.on('keyup-Q',()=>this.endBlock('keyboard'));
    this.pausedGame=false;this.pauseUi=null;this.input.keyboard.on('keydown-ESC',()=>this.pausedGame?this.resumeGame():this.pauseGame());
    this.add.text(W-170,18,'КАРТА',{fontSize:13,color:'#fff',backgroundColor:'#26334f',padding:9}).setOrigin(1,0).setScrollFactor(0).setDepth(40).setInteractive().on('pointerdown',()=>this.toggleMap());
    this.add.text(W-92,18,'🎒',{fontSize:22,color:'#fff',backgroundColor:'#26334f',padding:8}).setOrigin(1,0).setScrollFactor(0).setDepth(40).setInteractive().on('pointerdown',()=>this.toggleInventory());
    this.add.text(W-18,18,'Ⅱ',{fontSize:22,color:'#fff',backgroundColor:'#26334f',padding:8}).setOrigin(1,0).setScrollFactor(0).setDepth(40).setInteractive().on('pointerdown',()=>this.pausedGame?this.resumeGame():this.pauseGame());
    this.add.text(W-18,66,'ЗАДАНИЯ',{fontSize:12,color:'#fff',backgroundColor:'#26334f',padding:8}).setOrigin(1,0).setScrollFactor(0).setDepth(40).setInteractive().on('pointerdown',()=>this.toggleQuests());
    this.add.text(W-18,106,'НАВЫКИ',{fontSize:12,color:'#fff',backgroundColor:'#26334f',padding:8}).setOrigin(1,0).setScrollFactor(0).setDepth(40).setInteractive().on('pointerdown',()=>this.toggleSkills());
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
  spawn(x,y,hp,boss,type='stalker'){const palette={stalker:[0x41434d,0xd9e1eb],brute:[0x59402f,0xffb36b],wraith:[0x263e58,0x77dfff],hexer:[0x49305f,0xd5a2ff],shadow:[0x302044,0xe1b4ff],boss:[0x421d50,0xff7a9c]};const colors=palette[type]||palette.stalker;let e=this.actor(x,y,colors[0],colors[1],type==='stalker'?'enemy':type);const spriteTints={stalker:0xc5cbd6,brute:0xffbd83,wraith:0x79dcff,hexer:0xcda0ff,shadow:0xd9a5ff,boss:0xff789b};e.setBaseTint(spriteTints[type]||0xffffff);e.hp=hp;e.maxHp=hp;e.isBoss=boss;e.enemyType=type;e.attackPulse=0;const wide=boss?48:30;e.hpBack=this.add.rectangle(0,boss?-48:-39,wide,5,0x170e1b).setStrokeStyle(1,0xaaa0b9);e.hpFill=this.add.rectangle(-wide/2, boss?-48:-39,wide,3,0xe66b78).setOrigin(0,0.5);e.add([e.hpBack,e.hpFill]);if(type==='shadow'){e.add(this.add.circle(0,-14,24,0x9b59d0,.18).setStrokeStyle(2,0xdcb5ff,.8));e.shadowCooldown=1300}else if(type==='brute'){e.add(this.add.triangle(-12,-27,0,10,8,0,16,10,0xffb36b));e.add(this.add.triangle(12,-27,0,10,8,0,16,10,0xffb36b))}else if(type==='wraith'){e.add(this.add.circle(0,2,15,0x6fdcff,.18));e.setAlpha(.88)}else if(type==='hexer'){e.add(this.add.triangle(0,-29,-12,16,0,0,12,16,0xb88be8));e.add(this.add.circle(0,-18,3,0xffffff))}else if(boss){e.add(this.add.circle(0,-18,17,0xff547f,.18).setStrokeStyle(2,0xff9ab3))}if(type==='wraith')this.tweens.add({targets:e,alpha:.62,duration:700,yoyo:true,repeat:-1,ease:'Sine.easeInOut'});else if(boss)this.tweens.add({targets:e,scaleX:1.07,scaleY:1.07,duration:850,yoyo:true,repeat:-1,ease:'Sine.easeInOut'});else if(type==='brute')this.tweens.add({targets:e.torso,scaleX:1.08,duration:900,yoyo:true,repeat:-1,ease:'Sine.easeInOut'});this.enemies.add(e);return e}
  updateEnemyBar(e){if(!e?.active||!e.hpFill)return;const w=e.isBoss?48:30;e.hpFill.width=w*Phaser.Math.Clamp(e.hp/e.maxHp,0,1);e.hpFill.fillColor=e.hp/e.maxHp<.3?0xff3d4f:0xe66b78}
  fireHexer(e,targetX=this.player.x,targetY=this.player.y){const dx=targetX-e.x,dy=targetY-e.y,len=Math.max(1,Math.hypot(dx,dy));const p=this.add.circle(e.x,e.y,7,0xc58cff).setStrokeStyle(2,0xf0dcff).setDepth(44);this.physics.add.existing(p);p.body.setAllowGravity(false);p.body.setCircle(7);this.enemyProjectiles.add(p);p.body.setVelocity(dx/len*190,dy/len*190);p.life=2100;return p;}
  startHexerCast(e){if(!e?.active||this.mageCast)return false;const targetX=this.player.x,targetY=this.player.y;const line=this.add.line(0,0,e.x,e.y,targetX,targetY,0xc58cff,.72).setOrigin(0,0).setLineWidth(3).setDepth(43);const mark=this.add.circle(targetX,targetY,19,0xc58cff,.16).setStrokeStyle(2,0xe2c7ff).setDepth(43);this.mageCast={enemy:e,targetX,targetY,remaining:560,line,mark};e.castGlow=this.add.circle(0,-18,24,0xc58cff,.22).setStrokeStyle(2,0xe0c2ff);e.add(e.castGlow);this.tweens.add({targets:e.castGlow,scale:1.45,alpha:.04,duration:560,ease:'Sine.easeIn'});return true;}
  clearHexerCast(){const c=this.mageCast;if(!c)return;if(c.line?.active)c.line.destroy();if(c.mark?.active)c.mark.destroy();if(c.enemy?.castGlow?.active)c.enemy.castGlow.destroy();if(c.enemy)c.enemy.castGlow=null;this.mageCast=null;}
  setJoy(p){let dx=p.x-78,dy=p.y-(H-92),len=Math.min(34,Math.hypot(dx,dy)),a=Math.atan2(dy,dx);this.joy.x=Math.cos(a)*len/34;this.joy.y=Math.sin(a)*len/34;this.jk.setPosition(78+this.joy.x*28,H-92+this.joy.y*28)}
  hint(t){this.notice.setText(t);this.noticeTime=3400}
  hudUpdate(){this.hud.setText('❤ '+this.hp+'/100   Ур. '+this.level+'\n✦ '+this.coins+'   ◆ '+this.emeralds+'   ◈ '+this.diamonds+'\n⚡ '+Math.floor(this.stamina)+'/'+this.maxStamina+'   Враги: '+Math.min(this.kills,3)+'/3')}
  save(){try{localStorage.setItem(SAVE,JSON.stringify({version:1,playerX:this.player.x,playerY:this.player.y,hp:this.hp,stamina:this.stamina,coins:this.coins,emeralds:this.emeralds,diamonds:this.diamonds,collectedShards:this.collectedShards,level:this.level,xp:this.xp,skillPoints:this.skillPoints,weaponMastery:this.weaponMastery,lightMastery:this.lightMastery,heavyMastery:this.heavyMastery,attackPower:this.attackPower,diamondRuneOwned:this.diamondRuneOwned,kills:this.kills,weaponIndex:this.weaponIndex,armorIndex:this.armorIndex,weaponOwned:this.weaponOwned,armorOwned:this.armorOwned,questClaimed:this.questClaimed,npcTruthKnown:this.npcTruthKnown,cacheOpened:this.cacheOpened,guardianDefeated:this.guardianDefeated,reliquaryOpened:this.reliquaryOpened,puzzleStep:this.puzzleStep,vaultOpened:this.vaultOpened,updatedAt:Date.now()}))}catch{this.hint('Не удалось сохранить прогресс: память браузера недоступна.')}}
  buyHealingElixir(){if(this.emeralds<1){this.hint('Нужен 1 изумруд.');return false}if(this.hp>=100){this.hint('Здоровье уже полностью восстановлено.');return false}this.emeralds--;this.hp=Math.min(100,this.hp+35);this.hudUpdate();this.save();this.hint('Эликсир света: +35 здоровья.');return true}
  buyDiamondRune(){if(this.diamondRuneOwned){this.hint('Руна уже установлена.');return false}if(this.diamonds<1){this.hint('Нужен 1 алмаз.');return false}this.diamonds--;this.attackPower+=4;this.diamondRuneOwned=true;this.hudUpdate();this.save();this.hint('Алмазная руна усилила атаки на 4.');return true}
  openCache(){if(this.cacheOpened){this.hint('Сундук уже пуст.');return}this.cacheOpened=true;this.coins+=20;this.cache.list[1].setFillStyle(0x45352b);this.cache.list[2].setVisible(false);this.hint('Тайник найден! +20 монет и 40 опыта.');this.gainXp(40);this.hudUpdate();this.save()}
  openReliquary(){if(!this.guardianDefeated){this.hint('Реликварий запечатан. Сначала одолей проклятого дозорного.');return}if(this.reliquaryOpened){this.hint('Реликварий уже пуст.');return}this.reliquaryOpened=true;this.coins+=35;this.gainXp(75);this.reliquary.list[2].setVisible(false);this.reliquary.list[0].setFillStyle(0x34313e);this.hint('Печать дозорного получена! +35 монет и 75 опыта.');this.save()}
  openVault(){if(this.puzzleStep!==3){this.hint('Сначала открой скрытый проход: Страж → Исток → Корона.');return}if(this.vaultOpened){this.hint('Тайник уже пуст.');return}this.vaultOpened=true;this.coins+=45;this.vaultChest.list[1].setFillStyle(0x45352b);this.vaultChest.list[2].setVisible(false);this.hint('Секретный тайник найден! +45 монет и 90 опыта.');this.gainXp(90);this.save()}
  rollBonusCurrency(){const drops=[];if(Phaser.Math.Between(1,100)<=25)drops.push('emerald');if(Phaser.Math.Between(1,100)<=5)drops.push('diamond');return drops}
  spawnCurrencyDrop(source,kind,amount){const palette={gold:{color:0xf2c65d,edge:0xffefad,glyph:'✦'},emerald:{color:0x39c98a,edge:0xb5ffdb,glyph:'◆'},diamond:{color:0x63cfff,edge:0xe0f8ff,glyph:'◇'}};const p=palette[kind];if(!p)return null;const shadow=this.add.ellipse(0,7,23,9,0x050914,.5);const gem=this.add.polygon(0,0,kind==='gold'?[-7,-2,0,-8,7,-2,0,8]:[-7,0,0,-8,7,0,0,8],p.color).setStrokeStyle(2,p.edge);const shine=this.add.circle(-2,-3,2,p.edge,.9);const label=this.add.text(0,-17,'+'+amount,{fontSize:10,color:'#fff5cf',stroke:'#111827',strokeThickness:3}).setOrigin(.5);const drop=this.add.container(source.x,source.y,[shadow,gem,shine,label]).setDepth(16);drop.kind=kind;drop.amount=amount;drop.life=15000;this.currencyDrops.push(drop);this.tweens.add({targets:drop,y:drop.y-5,duration:620,yoyo:true,repeat:-1,ease:'Sine.easeInOut'});return drop}
  spawnEnemyLoot(e){const gold=e.isBoss?25:e.enemyType==='shadow'?12:e.enemyType==='hexer'?8:e.enemyType==='brute'?9:e.enemyType==='wraith'?7:5;this.spawnCurrencyDrop(e,'gold',gold);this.rollBonusCurrency().forEach(kind=>this.spawnCurrencyDrop(e,kind,1))}
  collectCurrencyDrop(drop){if(!drop?.active)return false;if(drop.kind==='gold')this.coins+=drop.amount;else if(drop.kind==='emerald')this.emeralds+=drop.amount;else if(drop.kind==='diamond')this.diamonds+=drop.amount;else return false;this.currencyDrops=this.currencyDrops.filter(d=>d!==drop);drop.destroy();this.hudUpdate();this.save();this.hint(drop.kind==='gold'?'Подобрано золото: +'+drop.amount:drop.kind==='emerald'?'Изумруд получен!':'Алмаз получен!');return true}
  defeatEnemy(e){if(!e?.active)return;if(e.meleeMark?.active)e.meleeMark.destroy();if(e.bruteMark?.active)e.bruteMark.destroy();this.clearShadowHunterEffects(e);if(this.mageCast?.enemy===e)this.clearHexerCast();this.spawnEnemyLoot(e);const boss=e.isBoss;if(e.optionalGuardian){this.guardianDefeated=true;this.coins+=25;this.hint('Проклятый дозорный пал. +25 монет. Путь к реликварию открыт!');this.save()}e.destroy();this.kills++;if(this.kills>=3&&!this.questClaimed){this.questClaimed=true;this.coins+=15;this.hint('Задание выполнено: зачистка руин. Награда: 15 монет!')}this.gainXp(boss?100:25);if(boss)this.end(true)}
  clearShadowHunterEffects(e){const dash=e?.shadowDash;if(!dash)return;if(dash.mark?.active)dash.mark.destroy();if(dash.line?.active)dash.line.destroy();e.shadowDash=null;e.body?.setVelocity(0,0)}
  updateShadowHunter(e,dt,distance){
    if(!e?.active)return;
    e.shadowCooldown=Math.max(0,(e.shadowCooldown||0)-dt);
    const dash=e.shadowDash;
    if(dash?.state==='windup'){
      dash.remaining-=dt;e.body.setVelocity(0,0);
      if(dash.remaining<=0){if(dash.mark?.active)dash.mark.destroy();if(dash.line?.active)dash.line.destroy();dash.mark=null;dash.line=null;dash.state='dash';dash.remaining=520;dash.hit=false;e.setTint(0xe8c5ff)}
      return;
    }
    if(dash?.state==='dash'){
      dash.remaining-=dt;e.body.setVelocity(dash.dirX*390,dash.dirY*390);
      if(!dash.hit&&Phaser.Math.Distance.Between(e.x,e.y,this.player.x,this.player.y)<29){dash.hit=true;this.hitPlayer(e,18);this.hint('Охотник из тени пронзил пространство!')}
      if(dash.remaining<=0){e.body.setVelocity(0,0);e.clearTint();e.shadowDash=null;e.shadowCooldown=2700}
      return;
    }
    const d=distance??Phaser.Math.Distance.Between(e.x,e.y,this.player.x,this.player.y);
    if(d>58&&d<310&&e.shadowCooldown<=0){
      const dx=this.player.x-e.x,dy=this.player.y-e.y,len=Math.max(1,Math.hypot(dx,dy));
      const targetX=this.player.x,targetY=this.player.y,dirX=dx/len,dirY=dy/len;
      const line=this.add.line(0,0,e.x,e.y,targetX,targetY,0xc58cff,.85).setOrigin(0,0).setLineWidth(4).setDepth(46);
      const mark=this.add.circle(targetX,targetY,27,0xc58cff,.2).setStrokeStyle(3,0xe5c7ff).setDepth(47);
      e.shadowDash={state:'windup',remaining:620,targetX,targetY,dirX,dirY,line,mark,hit:false};
      this.tweens.add({targets:mark,scale:1.45,alpha:.04,duration:620,ease:'Sine.easeIn'});
      this.hint('Охотник из тени фиксирует твоё положение! Уклоняйся!');
      return;
    }
    if(d>52&&d<260){const a=Math.atan2(this.player.y-e.y,this.player.x-e.x);e.body.setVelocity(Math.cos(a)*48,Math.sin(a)*48)}else e.body.setVelocity(0,0);
  }
  impactBurst(x,y){this.combatImpactCount++;for(let i=0;i<7;i++){const a=(Math.PI*2*i/7)+Phaser.Math.FloatBetween(-.18,.18),r=Phaser.Math.Between(18,42),dot=this.add.circle(x,y,Phaser.Math.Between(2,4),i%2?0x9be9ff:0xffd18a).setDepth(45);this.tweens.add({targets:dot,x:x+Math.cos(a)*r,y:y+Math.sin(a)*r-8,alpha:0,scale:.2,duration:260,ease:'Cubic.Out',onComplete:()=>dot.destroy()})}this.cameras.main.shake(75,.0018)}
  beginBlock(source='touch'){if(this.ended||this.pausedGame||this.stamina<=0)return false;if(!this.blockHeld){this.blockHeld=true;this.blockSource=source;this.blockStartedAt=this.time.now;this.hint('Защита поднята. Точное нажатие даст парирование.')}return true}
  endBlock(source){if(source&&this.blockSource!==source)return false;this.blockHeld=false;this.blockSource=null;return true}
  heavyAttack(){if(this.ended||this.pausedGame||this.heavyAttackCD>0)return false;const staminaCost=35-this.heavyMastery*3;if(this.stamina<staminaCost){this.hint('Недостаточно выносливости для тяжёлой атаки.');return false}this.stamina-=staminaCost;this.heavyAttackCD=900;const damage=Math.round((this.attackPower+this.weaponIndex*8)*(1.85+this.heavyMastery*.15));const ring=this.add.circle(this.player.x,this.player.y,28,0xffbd69,.1).setStrokeStyle(4,0xffdca0,.95).setDepth(44);this.tweens.add({targets:ring,scale:3.1,alpha:0,duration:320,ease:'Cubic.Out',onComplete:()=>ring.destroy()});this.tweens.add({targets:this.player.sprite,angle:this.player.sprite.angle+Phaser.Math.DegToRad(65),scaleX:1.9,scaleY:1.35,duration:130,yoyo:true,ease:'Quad.easeOut'});let hits=0;this.enemies.getChildren().slice().forEach(e=>{if(e.active&&Phaser.Math.Distance.Between(this.player.x,this.player.y,e.x,e.y)<100){hits++;e.hp-=damage;if(e.isBoss&&e.hp<=e.maxHp*.5&&!e.enraged)this.enrageBoss(e);this.updateEnemyBar(e);this.impactBurst(e.x,e.y-12);const label=this.add.text(e.x,e.y-50,'-'+damage,{fontSize:17,color:'#ffd28b',stroke:'#27152a',strokeThickness:4}).setOrigin(.5);this.tweens.add({targets:label,y:label.y-30,alpha:0,duration:520,onComplete:()=>label.destroy()});e.setTint(0xffdfaa);this.time.delayedCall(150,()=>e.active&&e.clearTint());if(e.hp<=0)this.defeatEnemy(e)}});this.cameras.main.shake(120,.003);this.hudUpdate();this.save();this.hint(hits?'Тяжёлый удар! Поражено целей: '+hits:'Тяжёлый удар рассёк воздух.');return true}
  rollCritical(){return Phaser.Math.Between(1,100)<=8}
  attack(){if(this.attackCD>0||this.ended||this.pausedGame)return;if(this.comboTimer<=0)this.comboStage=0;this.comboStage=this.comboStage%3+1;this.comboTimer=780;this.attackCD=350;const comboMultiplier=[1,1.18,1.45][this.comboStage-1];const critical=this.rollCritical();const damage=Math.round((this.attackPower+this.weaponIndex*8)*comboMultiplier*(critical?1.8:1));this.tweens.add({targets:this.player.sprite,angle:this.player.sprite.angle+Phaser.Math.DegToRad(18+this.comboStage*14),scaleX:1.75,scaleY:1.28,duration:85,yoyo:true,ease:'Quad.easeOut'});this.enemies.getChildren().slice().forEach(e=>{if(e.active&&Phaser.Math.Distance.Between(this.player.x,this.player.y,e.x,e.y)<76){e.hp-=damage;if(e.isBoss&&e.hp<=e.maxHp*.5&&!e.enraged)this.enrageBoss(e);this.updateEnemyBar(e);this.impactBurst(e.x,e.y-12);const label=critical?'КРИТ! -'+damage:this.comboStage===3?'КОМБО 3 · -'+damage:'-'+damage;const dmg=this.add.text(e.x,e.y-48,label,{fontSize:critical?16:14,color:critical?'#ffe08b':'#fff1d2',stroke:'#27152a',strokeThickness:3}).setOrigin(.5);this.tweens.add({targets:dmg,y:dmg.y-24,alpha:0,duration:450,onComplete:()=>dmg.destroy()});e.setTint(critical?0xffd77d:0xffffff);this.time.delayedCall(100,()=>e.active&&e.clearTint());if(e.hp<=0)this.defeatEnemy(e)}});this.hudUpdate()}
  useSkill(){if(this.ended||this.pausedGame||this.skillCD>0)return;this.skillCD=6000;const skillDamage=45+this.lightMastery*10;let hit=0;this.enemies.getChildren().slice().forEach(e=>{if(e.active&&Phaser.Math.Distance.Between(this.player.x,this.player.y,e.x,e.y)<155){e.hp-=skillDamage;this.updateEnemyBar(e);this.impactBurst(e.x,e.y-12);const dmg=this.add.text(e.x,e.y-48,'-'+skillDamage,{fontSize:15,color:'#a8f3ff',stroke:'#13263a',strokeThickness:3}).setOrigin(.5);this.tweens.add({targets:dmg,y:dmg.y-30,alpha:0,duration:520,onComplete:()=>dmg.destroy()});if(e.hp<=0){hit++;this.defeatEnemy(e)}}});this.hint(hit?'Вспышка света! Побеждено целей: '+hit:'Вспышка света! Враги слишком далеко.');}
  activateRune(index){if(this.vaultOpened||this.puzzleStep===3)return;const expected=[0,1,2][this.puzzleStep];if(index===expected){this.puzzleStep++;const r=this.puzzleRunes[index];r.base.list[1].setFillStyle(0x356b63);r.base.list[2].setFillStyle(0x8be6c5);r.base.list[3].setColor('#e1fff0');this.hint(this.puzzleStep===3?'Три печати откликнулись. Скрытый проход открыт!':'Печать «'+r.label+'» активирована. ('+this.puzzleStep+'/3)');if(this.puzzleStep===3){this.secretDoor.destroy();this.obstacles.remove(this.secretDoor)}this.save()}else{this.puzzleStep=0;this.puzzleRunes.forEach(r=>{r.base.list[1].setFillStyle(0x3e4650);r.base.list[2].setFillStyle(0x172b37);r.base.list[3].setColor('#c6e8ed')});this.hint('Порядок нарушен. Печати погасли. Подсказка высечена рядом: Страж → Исток → Корона.');this.save()}}
  toggleQuests(){if(this.questUi){this.questUi.destroy(true);this.questUi=null;this.pausedGame=false;return}if(this.ended)return;this.pausedGame=true;const ui=this.add.container(0,0).setScrollFactor(0).setDepth(116);this.questUi=ui;ui.add(this.add.rectangle(W/2,H/2,W,H,0x050817,.95));ui.add(this.add.rectangle(W/2,H/2,410,520,0x17213a,.99).setStrokeStyle(2,0x7896c8));ui.add(this.add.text(W/2,175,'ЖУРНАЛ ЗАДАНИЙ',{fontSize:21,color:'#eee5ff'}).setOrigin(.5));ui.add(this.add.text(48,230,'ГЛАВНОЕ · ЗАБЫТОЕ КОРОЛЕВСТВО',{fontSize:13,color:'#a9cfff'}));ui.add(this.add.text(48,275,(this.kills>=3?'✓ ':'○ ')+'Зачистить руины: победить 3 врагов\nПрогресс: '+Math.min(3,this.kills)+'/3\nНаграда: 15 монет'+(this.questClaimed?' · получена':''),{fontSize:16,color:'#e6edff',lineSpacing:9}));ui.add(this.add.text(48,390,'ПАМЯТЬ ОСКОЛКОВ',{fontSize:13,color:'#a9cfff'}));ui.add(this.add.text(48,430,'Собрать древние осколки света\nПрогресс: '+this.collectedShards.length+'/4\nКаждый осколок хранит часть правды о Великой Ночи.',{fontSize:15,color:'#e6edff',lineSpacing:9}));ui.add(this.add.text(48,535,'ТАЙНАЯ ТРОПА · '+this.puzzleStep+'/3 печатей активировано\n'+(this.vaultOpened?'Тайник найден':'Страж → Исток → Корона: открой скрытый проход')+'\n\nЦЕЛЬ: найти и победить Стража Пепла.',{fontSize:14,color:'#ffd9a1'}));const close=this.add.text(W/2,635,'ЗАКРЫТЬ',{fontSize:17,color:'#fff',backgroundColor:'#5937a0',padding:13}).setOrigin(.5).setInteractive();close.on('pointerdown',()=>this.toggleQuests());ui.add(close)}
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
    point(1110,180,0x9ab78c,5);point(1110,1370,0x9ab78c,5);
    point(720,1810,this.boss?.active?0xff7777:0x777777,7);
    const playerX=Phaser.Math.Clamp(this.player.x,0,1440),playerY=Phaser.Math.Clamp(this.player.y,0,1920);
    point(playerX,playerY,0xffd66e,7);
    ui.add(this.add.text(W/2,555,'Жёлтая — ты · Голубые — осколки · Красная — Страж Пепла',{fontSize:11,color:'#cbd8ef',align:'center'}).setOrigin(.5));
    ui.add(this.add.text(W/2,580,'Зелёные — маршруты · Оранжевая — восточная крипта',{fontSize:11,color:'#cbd8ef',align:'center'}).setOrigin(.5));
    const close=this.add.text(W/2,660,'ЗАКРЫТЬ КАРТУ',{fontSize:17,color:'#fff',backgroundColor:'#5937a0',padding:13}).setOrigin(.5).setInteractive();
    close.on('pointerdown',()=>this.toggleMap());ui.add(close);
  }
  gainXp(amount){this.xp+=amount;let needed=this.level*100;while(this.xp>=needed){this.xp-=needed;this.level++;this.skillPoints++;this.attackPower+=4;this.hp=Math.min(100,this.hp+20);this.hint('Уровень повышен! Уровень '+this.level+'. Получено очко навыка.');needed=this.level*100}this.hudUpdate();this.save()}
  buySkill(branch){if(this.skillPoints<1){this.hint('Нужно очко навыка. Повышай уровень, чтобы получить его.');return false}const levels={weapon:this.weaponMastery,light:this.lightMastery,heavy:this.heavyMastery};if(!(branch in levels)||levels[branch]>=3){this.hint('Эта ветка уже улучшена до максимума.');return false}this.skillPoints--;if(branch==='weapon'){this.weaponMastery++;this.attackPower+=3;this.hint('Мастерство оружия повышено: +3 к атаке.')}else if(branch==='light'){this.lightMastery++;this.hint('Световая магия усилена на 10 урона.')}else{this.heavyMastery++;this.hint('Тяжёлая атака усилена, расход выносливости снижен.')}this.hudUpdate();this.save();return true}
  toggleSkills(){if(this.skillsUi){this.skillsUi.destroy(true);this.skillsUi=null;this.pausedGame=false;return}if(this.ended)return;this.pausedGame=true;const ui=this.add.container(0,0).setScrollFactor(0).setDepth(118);this.skillsUi=ui;ui.add(this.add.rectangle(W/2,H/2,W,H,0x050817,.96));ui.add(this.add.rectangle(W/2,H/2,420,570,0x17213a,.99).setStrokeStyle(2,0x7896c8));ui.add(this.add.text(W/2,145,'ДРЕВО НАВЫКОВ',{fontSize:22,color:'#eee5ff'}).setOrigin(.5));ui.add(this.add.text(W/2,185,'УРОВЕНЬ '+this.level+'  ·  ОЧКИ: '+this.skillPoints,{fontSize:15,color:'#ffe0a6'}).setOrigin(.5));const rows=[{key:'weapon',y:255,title:'МАСТЕРСТВО ОРУЖИЯ',desc:'Каждый уровень: +3 к базовой силе атаки.',level:this.weaponMastery},{key:'light',y:375,title:'СВЕТЛОВАЯ МАГИЯ',desc:'Каждый уровень: +10 урона вспышки света.',level:this.lightMastery},{key:'heavy',y:495,title:'ТЯЖЁЛЫЙ УДАР',desc:'Каждый уровень: +0.15 к множителю и −3 выносливости.',level:this.heavyMastery}];rows.forEach(row=>{ui.add(this.add.text(42,row.y,row.title+'  ·  '+row.level+'/3',{fontSize:14,color:'#c8e3ff'}));ui.add(this.add.text(42,row.y+27,row.desc,{fontSize:11,color:'#d4dbea',wordWrap:{width:390}}));const button=this.add.text(42,row.y+56,this.skillPoints>0&&row.level<3?'УЛУЧШИТЬ · 1 ОЧКО':'НЕДОСТУПНО',{fontSize:12,color:'#fff',backgroundColor:row.level>=3?'#3a3f4b':'#3b5d75',padding:{x:10,y:7}}).setInteractive();button.on('pointerdown',()=>{this.buySkill(row.key);this.toggleSkills();this.toggleSkills()});ui.add(button)});const close=this.add.text(W/2,700,'ВЕРНУТЬСЯ',{fontSize:16,color:'#fff',backgroundColor:'#5937a0',padding:10}).setOrigin(.5).setInteractive();close.on('pointerdown',()=>this.toggleSkills());ui.add(close)}
  toggleInventory(){if(this.inventoryUi){this.inventoryUi.destroy(true);this.inventoryUi=null;this.pausedGame=false;return}if(this.ended)return;this.pausedGame=true;const ui=this.add.container(0,0).setScrollFactor(0).setDepth(110);this.inventoryUi=ui;ui.add(this.add.rectangle(W/2,H/2,W,H,0x050817,.96));ui.add(this.add.rectangle(W/2,H/2,430,700,0x17213a,.99).setStrokeStyle(2,0x8e78c8));ui.add(this.add.text(W/2,75,'СНАРЯЖЕНИЕ И ЛАВКА',{fontSize:20,color:'#eee5ff'}).setOrigin(.5));ui.add(this.add.text(38,118,'Ур. '+this.level+' · HP '+this.hp+'/100 · ✦ '+this.coins+' · ◆ '+this.emeralds+' · ◈ '+this.diamonds,{fontSize:13,color:'#f0f3ff'}));ui.add(this.add.text(38,158,'ОРУЖИЕ',{fontSize:15,color:'#a9cfff'}));const weapons=[['Ржавый клинок',0,0],['Меч стража',25,8],['Клинок света',60,16]];weapons.forEach(([name,cost,bonus],i)=>{const owned=this.weaponOwned.includes(i),equipped=this.weaponIndex===i;const label=(equipped?'✓ ':'')+name+'  +'+bonus+' урона'+(owned?(equipped?' · надето':' · надеть'):' · '+cost+' мон.');const b=this.add.text(38,190+i*43,label,{fontSize:14,color:owned?'#e7efff':'#c6b8a8',backgroundColor:equipped?'#315b50':'#26334f',padding:{x:8,y:8}}).setInteractive();b.on('pointerdown',()=>{if(owned){this.weaponIndex=i}else if(this.coins>=cost){this.coins-=cost;this.weaponOwned.push(i);this.weaponIndex=i;this.hint('Куплено: '+name)}else{this.hint('Не хватает монет: нужно '+cost)}this.save();this.toggleInventory();this.toggleInventory()});ui.add(b)});ui.add(this.add.text(38,335,'БРОНЯ',{fontSize:15,color:'#a9cfff'}));const armors=[['Поношенная одежда',0,0],['Кожаная броня',30,25],['Доспех света',70,45]];armors.forEach(([name,cost,def],i)=>{const owned=this.armorOwned.includes(i),equipped=this.armorIndex===i;const label=(equipped?'✓ ':'')+name+'  −'+def+'% урона'+(owned?(equipped?' · надета':' · надеть'):' · '+cost+' мон.');const b=this.add.text(38,367+i*43,label,{fontSize:14,color:owned?'#e7efff':'#c6b8a8',backgroundColor:equipped?'#315b50':'#26334f',padding:{x:8,y:8}}).setInteractive();b.on('pointerdown',()=>{if(owned){this.armorIndex=i}else if(this.coins>=cost){this.coins-=cost;this.armorOwned.push(i);this.armorIndex=i;this.hint('Куплено: '+name)}else{this.hint('Не хватает монет: нужно '+cost)}this.save();this.toggleInventory();this.toggleInventory()});ui.add(b)});ui.add(this.add.text(38,515,'РЮКЗАК',{fontSize:15,color:'#a9cfff'}));ui.add(this.add.text(38,548,'Осколки: '+this.collectedShards.length+'/4 · Победы: '+this.kills+'\nАтака: '+(this.attackPower+this.weaponIndex*8)+' · Защита: '+[0,25,45][this.armorIndex]+'%\nАлмазная руна: '+(this.diamondRuneOwned?'установлена':'не найдена'),{fontSize:12,color:'#dce7fa',lineSpacing:5}));const elixir=this.add.text(38,590,'КУПИТЬ ЭЛИКСИР СВЕТА  ·  1 ◆  ·  +35 HP',{fontSize:12,color:'#d8ffe9',backgroundColor:'#24513f',padding:{x:8,y:7}}).setInteractive();elixir.on('pointerdown',()=>{this.buyHealingElixir();this.toggleInventory();this.toggleInventory()});ui.add(elixir);const rune=this.add.text(38,630,'АЛМАЗНАЯ РУНА  ·  1 ◈  ·  +4 АТАКИ',{fontSize:12,color:'#e2f6ff',backgroundColor:'#23465d',padding:{x:8,y:7}}).setInteractive();rune.on('pointerdown',()=>{this.buyDiamondRune();this.toggleInventory();this.toggleInventory()});ui.add(rune);const close=this.add.text(W/2,690,'ВЕРНУТЬСЯ В ИГРУ',{fontSize:17,color:'#fff',backgroundColor:'#5937a0',padding:12}).setOrigin(.5).setInteractive();close.on('pointerdown',()=>this.toggleInventory());ui.add(close)}
  dash(){if(this.ended||this.pausedGame||this.dashCD>0)return;let v=this.move||new Phaser.Math.Vector2();if(!v.lengthSq())v=new Phaser.Math.Vector2(0,-1);this.dashCD=900;this.dashingUntil=this.time.now+150;this.invuln=Math.max(this.invuln,260);const ghost=this.add.image(this.player.x,this.player.y-3,this.player.sprite.texture.key).setOrigin(.5).setScale(this.player.sprite.scaleX,this.player.sprite.scaleY).setFlipX(this.player.sprite.flipX).setTint(0x9ceaff).setAlpha(.48).setDepth(this.player.depth-1);this.dashAfterimageCount++;this.tweens.add({targets:ghost,x:ghost.x-v.x*24,y:ghost.y-v.y*24,alpha:0,scaleX:ghost.scaleX*.82,scaleY:ghost.scaleY*.82,duration:230,ease:'Cubic.Out',onComplete:()=>ghost.destroy()});this.cameras.main.shake(65,.0012);this.player.body.setVelocity(v.x*440,v.y*440);this.time.delayedCall(150,()=>{if(this.player?.active&&this.time.now>=this.dashingUntil)this.player.body.setVelocity(0,0)})}
  collectShard(s){if(!s?.active)return;const id=s.shardId;if(this.collectedShards.includes(id)){s.destroy();return}this.collectedShards.push(id);s.destroy();this.coins++;const memories=['Королевский архив: «В ночь перед катастрофой двор приказал запечатать солнечный храм».','Память стражника: «Нам велели не выпускать жителей из нижнего города. Приказ пришёл из самого дворца».','Запись учёного: «Источник не погас сам. Его сердце перегрузили, пытаясь подчинить свет короне».','Последнее воспоминание: «Король знал цену ритуала. Он выбрал власть — и обрёк целый мир».'];this.hint('Осколок '+(id+1)+'/4 · '+memories[id]);this.hudUpdate();this.save()}
  beginBruteSlam(e){if(!e?.active||e.bruteCooldown>0||e.bruteWindup>0)return;e.bruteWindup=680;e.bruteCooldown=2100;e.bruteMark=this.add.circle(e.x,e.y,78,0xff8a45,.18).setStrokeStyle(3,0xffb36b).setDepth(45);this.tweens.add({targets:e.bruteMark,scale:1.18,alpha:.08,duration:680,ease:'Sine.easeIn',onComplete:()=>{if(e.bruteMark?.active)e.bruteMark.destroy()}})}
  beginEnemyStrike(e){if(!e?.active||e.isBoss||e.enemyType==='hexer'||e.meleeCooldown>0||e.meleeWindup>0)return;e.meleeWindup=420;e.meleeTarget={x:this.player.x,y:this.player.y};e.meleeMark=this.add.circle(this.player.x,this.player.y,34,0xff425e,.22).setStrokeStyle(3,0xff718b).setDepth(46);this.meleeTelegraphCount++;this.tweens.add({targets:e.meleeMark,scale:1.55,alpha:.05,duration:420,ease:'Sine.easeIn',onComplete:()=>{if(e.meleeMark?.active)e.meleeMark.destroy()}})}
  enrageBoss(e){if(!e?.active||e.enraged)return;e.enraged=true;e.setBaseTint(0xff496e);const aura=this.add.circle(0,0,39,0xff3158,.16).setStrokeStyle(3,0xff7897);e.add(aura);e.enrageAura=aura;this.tweens.add({targets:aura,scale:1.28,alpha:.04,duration:620,yoyo:true,repeat:-1,ease:'Sine.easeInOut'});this.bossAttackCD=Math.min(this.bossAttackCD,1600);this.hint('Страж Пепла впал в ярость! Его атаки стали быстрее и сильнее.');}
  hitPlayer(e,rawOverride){if(this.invuln>0||!e.active)return false;let raw=rawOverride??(e.isBoss?20:e.enemyType==='brute'?13:e.enemyType==='wraith'?6:e.enemyType==='hexer'?9:8);if(this.blockHeld&&this.stamina>0){const timing=this.time.now-this.blockStartedAt;if(timing<=260){this.parryCount++;this.invuln=320;if(e.isBoss)this.bossAttackCD=2400;this.stamina=Math.min(this.maxStamina,this.stamina+12);e.meleeCooldown=1800;e.bruteCooldown=1800;e.meleeWindup=0;e.bruteWindup=0;if(e.meleeMark?.active)e.meleeMark.destroy();if(e.bruteMark?.active)e.bruteMark.destroy();const flash=this.add.circle(this.player.x,this.player.y,24,0x9ffaff,.2).setStrokeStyle(3,0xd5ffff).setDepth(48);this.tweens.add({targets:flash,scale:2.6,alpha:0,duration:280,onComplete:()=>flash.destroy()});this.hudUpdate();this.save();this.hint('ИДЕАЛЬНОЕ ПАРИРОВАНИЕ! Противник ошеломлён.');return true}this.stamina=Math.max(0,this.stamina-18);raw=Math.max(1,Math.round(raw*.25));if(this.stamina<=0)this.endBlock()}this.invuln=850;const reduction=[0,.25,.45][this.armorIndex]||0;this.hp=Math.max(0,this.hp-Math.max(1,Math.round(raw*(1-reduction))));this.player.setTint(0xff7777);this.time.delayedCall(180,()=>this.player.active&&this.player.clearTint());this.hudUpdate();this.save();if(!this.hp)this.end(false);return false}
  end(win){if(this.ended)return;this.ended=true;this.pausedGame=true;this.player.body.setVelocity(0,0);this.enemies.getChildren().forEach(e=>{e.body?.setVelocity(0,0);if(e.meleeMark?.active)e.meleeMark.destroy();if(e.bruteMark?.active)e.bruteMark.destroy();this.clearShadowHunterEffects(e)});this.enemyProjectiles?.clear(true,true);this.clearHexerCast();const box=this.add.rectangle(W/2,H/2,360,220,0x0b1024,.97).setScrollFactor(0).setDepth(60).setStrokeStyle(2,0x9b7cff);this.add.text(W/2,H/2-55,win?'ПОБЕДА':'ПОРАЖЕНИЕ',{fontSize:30,color:'#f0d7ff'}).setOrigin(.5).setScrollFactor(0).setDepth(61);this.add.text(W/2,H/2,'Страж Пепла '+(win?'повержен.':'оказался сильнее.'),{fontSize:15,color:'#d8e5f4'}).setOrigin(.5).setScrollFactor(0).setDepth(61);this.add.text(W/2,H/2+65,'НАЧАТЬ ЗАНОВО',{fontSize:17,color:'#fff',backgroundColor:'#5831a5',padding:12}).setOrigin(.5).setScrollFactor(0).setDepth(62).setInteractive().on('pointerdown',()=>{localStorage.removeItem(SAVE);this.scene.stop();this.scene.start('menu')})}
  pauseGame(){if(this.pausedGame)return;this.pausedGame=true;this.pauseUi=this.add.container(0,0).setScrollFactor(0).setDepth(100);
    const bg=this.add.rectangle(W/2,H/2,W,H,0x050817,.88);
    const title=this.add.text(W/2,H/2-55,'ПАУЗА',{fontSize:32,color:'#f0eaff'}).setOrigin(.5);
    const btn=this.add.text(W/2,H/2+25,'ПРОДОЛЖИТЬ',{fontSize:19,color:'#fff',backgroundColor:'#5937a0',padding:16}).setOrigin(.5).setInteractive();
    btn.on('pointerdown',()=>this.resumeGame());this.pauseUi.add([bg,title,btn]);
  }
  resumeGame(){if(!this.pausedGame)return;this.pausedGame=false;if(this.pauseUi){this.pauseUi.destroy(true);this.pauseUi=null}}
  update(t,dt){if(this.pausedGame)return;if(this.ambientLights)this.ambientLights.forEach(m=>{m.phase+=dt*.001*m.speed;m.sprite.y=m.originY+Math.sin(m.phase)*9;m.sprite.alpha=.25+Math.abs(Math.sin(m.phase))*.35});this.autosaveCD+=dt;if(this.autosaveCD>=5000){this.autosaveCD=0;this.save()}this.attackCD=Math.max(0,this.attackCD-dt);this.comboTimer=Math.max(0,this.comboTimer-dt);if(this.comboTimer<=0)this.comboStage=0;this.heavyAttackCD=Math.max(0,(this.heavyAttackCD||0)-dt);if(this.blockHeld){this.stamina=Math.max(0,this.stamina-dt*.018);if(this.stamina<=0)this.endBlock()}else this.stamina=Math.min(this.maxStamina,this.stamina+dt*.022);this.staminaHudCD=(this.staminaHudCD||0)+dt;if(this.staminaHudCD>=250){this.staminaHudCD=0;this.hudUpdate()}this.skillCD=Math.max(0,this.skillCD-dt);this.dashCD=Math.max(0,this.dashCD-dt);this.invuln=Math.max(0,this.invuln-dt);if(this.noticeTime>0&&(this.noticeTime-=dt)<=0)this.notice.setText('');
    let k=this.keys,x=(k.A.isDown||k.LEFT.isDown?-1:0)+(k.D.isDown||k.RIGHT.isDown?1:0),y=(k.W.isDown||k.UP.isDown?-1:0)+(k.S.isDown||k.DOWN.isDown?1:0);if(this.joy.active){x=this.joy.x;y=this.joy.y}
    this.move=new Phaser.Math.Vector2(x,y).normalize();
    const px=this.player.x,py=this.player.y;
    const blockers=[...this.obstacles.getChildren(),...this.naturalTrees.getChildren()];const overlapping=blockers.some(o=>o.active&&o.body&&Math.abs(px-o.x)<(this.player.body.width+o.body.width)/2&&Math.abs(py-o.y)<(this.player.body.height+o.body.height)/2);
    if(overlapping){this.player.setPosition(this.lastSafePlayer.x,this.lastSafePlayer.y);this.player.body.reset(this.lastSafePlayer.x,this.lastSafePlayer.y)}else{this.lastSafePlayer.x=px;this.lastSafePlayer.y=py}
    this.shards.slice().forEach(s=>{if(s.active&&Phaser.Math.Distance.Between(this.player.x,this.player.y,s.x,s.y)<25)this.collectShard(s)});
    this.currencyDrops.slice().forEach(drop=>{if(!drop.active){this.currencyDrops=this.currencyDrops.filter(d=>d!==drop);return}drop.life-=dt;if(Phaser.Math.Distance.Between(this.player.x,this.player.y,drop.x,drop.y)<29)this.collectCurrencyDrop(drop);else if(drop.life<=0){this.currencyDrops=this.currencyDrops.filter(d=>d!==drop);drop.destroy()}});
    this.npcNearby=Phaser.Math.Distance.Between(this.player.x,this.player.y,this.npc.x,this.npc.y)<78;this.cacheNearby=Phaser.Math.Distance.Between(this.player.x,this.player.y,235,690)<78;this.cachePrompt.setText(this.cacheNearby?(this.cacheOpened?'СУНДУК ПУСТ':'E · ОТКРЫТЬ СУНДУК'):'');this.cachePrompt.setPosition(235,650);this.reliquaryNearby=Phaser.Math.Distance.Between(this.player.x,this.player.y,805,790)<88;this.reliquaryPrompt.setText(this.reliquaryNearby?(this.reliquaryOpened?'РЕЛИКВАРИЙ ПУСТ':this.guardianDefeated?'E · ЗАБРАТЬ ПЕЧАТЬ':'ЗАПЕРТО · ПОБЕДИ ДОЗОРНОГО'):'');this.runeNearby=this.puzzleRunes.findIndex(r=>Phaser.Math.Distance.Between(this.player.x,this.player.y,r.x,r.y)<72);this.vaultNearby=Phaser.Math.Distance.Between(this.player.x,this.player.y,270,1120)<82;this.vaultPrompt.setText(this.vaultNearby?(this.vaultOpened?'ТАЙНИК ОПУСТОШЁН':this.puzzleStep===3?'E · ОТКРЫТЬ ТАЙНИК':'ПРОХОД ЗАПЕЧАТАН'):'');this.interactButton.setAlpha(this.npcNearby||this.cacheNearby||this.reliquaryNearby||this.runeNearby>=0||this.vaultNearby?1:.38);const interact=this.interactPressed;this.interactPressed=false;if(interact&&this.runeNearby>=0){this.activateRune(this.runeNearby)}else if(interact&&this.vaultNearby){this.openVault()}else if(interact&&this.reliquaryNearby){this.openReliquary()}else if(interact&&this.cacheNearby){this.openCache()}else if(this.npcNearby&&interact){if(this.collectedShards.length===4){this.npcTruthKnown=true;this.hint('Странник: «Теперь ты знаешь правду. Король сам запустил ритуал, чтобы навсегда подчинить источник. Страж Пепла был его последним хранителем — и последней жертвой».')}else{this.hint('Странник: «Собери четыре осколка. Они покажут, что произошло в ночь, когда исчезло солнце».')}}if(!this.dashingUntil||this.time.now>=this.dashingUntil)this.player.body.setVelocity(this.move.x*170,this.move.y*170);if(this.move.lengthSq()){this.player.facing=this.move.x<-.08?-1:this.move.x>.08?1:this.player.facing;this.player.sprite.setFlipX(this.player.facing<0);this.player.sprite.angle=Phaser.Math.Linear(this.player.sprite.angle,Phaser.Math.Clamp(this.move.x*7,-7,7),.22);this.player.sprite.y=-4+Math.sin(t*.025)*1.6;this.player.shadow.scaleX=.82}else{this.player.sprite.angle=Phaser.Math.Linear(this.player.sprite.angle,0,.18);this.player.sprite.y=Phaser.Math.Linear(this.player.sprite.y,-3,.12);this.player.shadow.scaleX=1}
    this.enemies.getChildren().forEach(e=>{if(!e.active)return;let d=Phaser.Math.Distance.Between(e.x,e.y,this.player.x,this.player.y);e.meleeCooldown=Math.max(0,(e.meleeCooldown||0)-dt);e.bruteCooldown=Math.max(0,(e.bruteCooldown||0)-dt);if(e.enemyType==='shadow'){this.updateShadowHunter(e,dt,d);return}if(e.bruteWindup>0){e.bruteWindup-=dt;e.body.setVelocity(0,0);if(e.bruteWindup<=0){if(e.bruteMark?.active)e.bruteMark.destroy();e.bruteMark=null;if(Phaser.Math.Distance.Between(e.x,e.y,this.player.x,this.player.y)<82&&this.invuln<=0)this.hitPlayer(e)}return}if(e.enemyType==='brute'&&d<82&&e.bruteCooldown<=0){this.beginBruteSlam(e);e.body.setVelocity(0,0);return}if(e.meleeWindup>0){e.meleeWindup-=dt;e.body.setVelocity(0,0);if(e.meleeWindup<=0){if(e.meleeMark?.active)e.meleeMark.destroy();e.meleeMark=null;if(d<48&&this.invuln<=0){const parried=this.hitPlayer(e);if(!parried)e.meleeCooldown=1250}else e.meleeCooldown=1250}return}if(!e.isBoss&&e.enemyType!=='hexer'&&d<38&&e.meleeCooldown<=0){this.beginEnemyStrike(e);e.body.setVelocity(0,0);return}const a=Math.atan2(this.player.y-e.y,this.player.x-e.x);if(d>20){e.facing=Math.cos(a)<0?-1:1;e.sprite.setFlipX(e.facing<0);e.sprite.y=-3+Math.sin(t*.018+e.x*.03)*1.2}else e.sprite.y=Phaser.Math.Linear(e.sprite.y,-3,.15);if(e.enemyType==='hexer'){if(d<145)e.body.setVelocity(-Math.cos(a)*38,-Math.sin(a)*38);else if(d>230)e.body.setVelocity(Math.cos(a)*35,Math.sin(a)*35);else e.body.setVelocity(0,0)}else if(d<240){const speed=e.isBoss?(e.enraged?78:58):e.enemyType==='brute'?30:e.enemyType==='wraith'?78:52;e.body.setVelocity(Math.cos(a)*speed,Math.sin(a)*speed)}else e.body.setVelocity(0,0)});
    if(this.mageCast){const cast=this.mageCast;cast.remaining-=dt;if(!cast.enemy?.active||cast.remaining<=0){if(cast.enemy?.active)this.fireHexer(cast.enemy,cast.targetX,cast.targetY);this.clearHexerCast();this.enemyProjectileCD=2300}}else{this.enemyProjectileCD-=dt;if(this.enemyProjectileCD<=0){const mage=this.enemies.getChildren().find(e=>e.active&&e.enemyType==='hexer'&&Phaser.Math.Distance.Between(e.x,e.y,this.player.x,this.player.y)<330);if(mage)this.startHexerCast(mage)}}
    this.enemyProjectiles.getChildren().slice().forEach(p=>{p.life-=dt;if(p.life<=0||!p.active){p.destroy();return}if(Phaser.Math.Distance.Between(p.x,p.y,this.player.x,this.player.y)<22){p.destroy();if(this.invuln<=0){const blocked=this.hitPlayer({active:true,isBoss:false,enemyType:'hexer'},11);if(!blocked)this.hint('Маг поразил тебя снарядом!')}}});
    this.bossAttackCD-=dt;if(this.boss.active&&this.bossAttackCD<=900&&!this.bossTelegraph){this.bossTelegraph=this.add.circle(this.boss.x,this.boss.y,125,0xff3355,.16).setStrokeStyle(3,0xff718b);this.bossAttackCD=900}
    if(this.boss.active&&this.bossTelegraph&&this.bossAttackCD<=0){this.bossTelegraph.destroy();this.bossTelegraph=null;this.bossAttackCD=this.boss.enraged?2700:4200;const d=Phaser.Math.Distance.Between(this.player.x,this.player.y,this.boss.x,this.boss.y);if(d<125&&this.invuln<=0){const parried=this.hitPlayer(this.boss,this.boss.enraged?29:24);if(!parried)this.hint('Ударная волна Стража Пепла!')}}
    let near=this.boss.active&&Phaser.Math.Distance.Between(this.player.x,this.player.y,this.boss.x,this.boss.y)<300;this.bossLabel.setVisible(near);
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

const game = new Phaser.Game({type:Phaser.AUTO,parent:'game',width:W,height:H,backgroundColor:'#090d20',physics:{default:'arcade',arcade:{debug:false}},scale:{mode:Phaser.Scale.FIT,autoCenter:Phaser.Scale.CENTER_BOTH},scene:[Menu,Intro,Game,IsoPreview]});

// Test-only controls are exposed only when the page is opened with ?test=1.
if (new URLSearchParams(location.search).has('test')) {
  window.__ECHO_TEST__ = {
    game,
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
