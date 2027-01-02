import Phaser from "phaser";
import { WORLD, ITEMS, ENEMIES, QUESTS } from "../data/content.js";
import { SaveSystem, freshState } from "../systems/save.js";

export class WorldScene extends Phaser.Scene {
  constructor(){ super("World"); this.state=null; this.enemies=[]; this.effects=[]; this.attackAt=0; this.dodgeAt=0; this.blocking=false; this.panel=null; this.comboStep=0; this.comboResetAt=0; }
  init(data){ this.fresh=!!data.fresh; }
  create(){
    this.state=this.fresh?freshState():SaveSystem.load();
    if(this.fresh) SaveSystem.save(this.state);
    this.physics.world.setBounds(0,0,WORLD.bounds.width,WORLD.bounds.height);
    this.cameras.main.setBounds(0,0,WORLD.bounds.width,WORLD.bounds.height);
    this.drawWorld();
    this.createPlayer();
    this.createEnemies();
    this.createBoss();
    this.createActors();
    this.cameras.main.startFollow(this.player,true,.08,.08);
    this.cameras.main.setZoom(Math.min(1.15,this.scale.width/850));
    this.cursors=this.input.keyboard.createCursorKeys();
    this.keys=this.input.keyboard.addKeys("W,A,S,D,SPACE,SHIFT,E,I,M,Q,K,ESC");
    this.createHud();
    this.input.keyboard.on("keydown-ESC",()=>this.closePanel());
    this.input.keyboard.on("keydown-I",()=>this.togglePanel("inventory"));
    this.input.keyboard.on("keydown-Q",()=>this.togglePanel("quests"));
    this.input.keyboard.on("keydown-M",()=>this.togglePanel("map"));
    this.input.keyboard.on("keydown-K",()=>this.togglePanel("skills"));
    this.input.keyboard.on("keydown-SPACE",()=>this.attack());
    this.input.keyboard.on("keydown-SHIFT",()=>this.dodge());
    this.input.keyboard.on("keydown-E",()=>this.interact());
    this.time.addEvent({delay:10000,loop:true,callback:()=>this.autosave()});
    this.events.once("shutdown",()=>this.autosave());
    this.showToast("Пепельная чаща • Найдите Миру у костра");
  }
  drawWorld(){
    const g=this.add.graphics();
    g.fillStyle(0x26372b); g.fillRect(0,0,WORLD.bounds.width,WORLD.bounds.height);
    // Hand-painted forest floor patches and winding paths
    for(let i=0;i<240;i++){ const x=Phaser.Math.Between(20,2580),y=Phaser.Math.Between(20,1880);
      g.fillStyle(i%3===0?0x344735:0x1e3026,Phaser.Math.FloatBetween(.16,.42)); g.fillEllipse(x,y,Phaser.Math.Between(35,110),Phaser.Math.Between(18,65)); }
    g.lineStyle(88,0x71694b,.24); g.beginPath(); g.moveTo(260,990); g.lineTo(620,1080); g.lineTo(900,820); g.lineTo(1240,880); g.lineTo(1570,640); g.lineTo(2110,520); g.strokePath();
    g.lineStyle(22,0x9b8c63,.23); g.beginPath(); g.moveTo(260,990); g.lineTo(620,1080); g.lineTo(900,820); g.lineTo(1240,880); g.lineTo(1570,640); g.lineTo(2110,520); g.strokePath();
    // river
    g.lineStyle(75,0x294e50,.95); g.beginPath(); g.moveTo(1050,0); g.lineTo(980,360); g.lineTo(1130,690); g.lineTo(1000,1040); g.lineTo(1120,1390); g.lineTo(1010,1900); g.strokePath();
    g.lineStyle(5,0x8db7a1,.3); g.beginPath(); g.moveTo(1050,0); g.lineTo(980,360); g.lineTo(1130,690); g.lineTo(1000,1040); g.lineTo(1120,1390); g.lineTo(1010,1900); g.strokePath();
    // trees, rocks, ruins
    for(let i=0;i<165;i++){
      const x=Phaser.Math.Between(55,2540),y=Phaser.Math.Between(65,1840);
      if(Math.abs(x-1050)<95 || (x>260&&x<2200&&Math.abs(y-(990-(x-260)*.22))<72)) continue;
      this.drawTree(x,y,Phaser.Math.Between(18,32));
    }
    for(let i=0;i<42;i++){ const x=Phaser.Math.Between(90,2500),y=Phaser.Math.Between(90,1800);
      g.fillStyle(0x536052,.7); g.fillEllipse(x,y,Phaser.Math.Between(16,35),Phaser.Math.Between(9,20)); }
    // broken sanctuary
    const ruin=this.add.graphics(); ruin.fillStyle(0x667064,.8);
    [[1900,340],[1980,330],[2060,350],[1940,420],[2020,440]].forEach(([x,y])=>{ruin.fillRect(x,y,38,78);ruin.fillRect(x-8,y-7,54,12);});
    this.add.text(1980,285,"СВЯТИЛИЩЕ КОРНЕЙ",{fontFamily:"Georgia",fontSize:"13px",color:"#d5d0ad",letterSpacing:2}).setOrigin(.5);
    this.add.text(320,850,"ЛАГЕРЬ УГАСШИХ",{fontFamily:"Georgia",fontSize:"12px",color:"#d5cba7",letterSpacing:2}).setOrigin(.5);
    this.add.zone(1100,1000,100,180).setName("river");
  }
  drawTree(x,y,r){
    const c=this.add.container(x,y);
    const shadow=this.add.ellipse(5,14,r*2.1,r*.7,0x101b15,.35);
    const trunk=this.add.rectangle(0,5,r*.34,r*1.35,0x4b3b2b).setOrigin(.5,1);
    const crown=this.add.circle(0,-r*.55,r,0x1c3428).setStrokeStyle(2,0x506447,.6);
    const crown2=this.add.circle(-r*.34,-r*.78,r*.58,0x294431,.8);
    c.add([shadow,trunk,crown,crown2]); c.setDepth(y);
  }
  makeTexture(key,body,accent){
    if(this.textures.exists(key)) return;
    const g=this.make.graphics({x:0,y:0,add:false});
    g.fillStyle(0x111912,.4);g.fillEllipse(24,49,32,10);
    g.fillStyle(body);g.fillEllipse(24,29,25,30);g.fillStyle(accent);g.fillCircle(24,12,10);
    g.fillStyle(0xe4d6ae);g.fillCircle(20,11,2);g.fillCircle(28,11,2);
    g.fillStyle(0x3a3027);g.fillRect(15,39,7,10);g.fillRect(27,39,7,10);
    g.generateTexture(key,48,54);g.destroy();
  }
  createPlayer(){
    this.makeTexture("hero",0x536e59,0xd7c18e);
    this.player=this.physics.add.sprite(this.state.player.x,this.state.player.y,"hero").setDepth(1000).setCollideWorldBounds(true);
    this.player.body.setSize(22,22).setOffset(13,25);
    this.player.setData("invulnerable",0);
  }
  spawnEnemy(type,x,y){
    const d=ENEMIES[type]; this.makeTexture(type,d.color,0xddd0a8);
    const s=this.physics.add.sprite(x,y,type).setDepth(y).setCollideWorldBounds(true);
    s.body.setSize(24,22).setOffset(12,26);
    s.setData({type,hp:d.hp,maxHp:d.hp,attackAt:0,alert:false,stun:0});
    this.enemies.push(s); return s;
  }
  createEnemies(){
    this.spawnEnemy("lurker",760,780);this.spawnEnemy("lurker",900,1120);this.spawnEnemy("lurker",1470,870);
    this.spawnEnemy("archer",1320,480);this.spawnEnemy("archer",1780,850);
    this.spawnEnemy("wisp",1160,1260);this.spawnEnemy("wisp",1640,360);
    this.spawnEnemy("elite",1860,700);
  }
  createBoss(){
    this.makeTexture("boss",0x5b4636,0xb7d18b);
    this.boss=this.physics.add.sprite(WORLD.boss.x,WORLD.boss.y,"boss").setScale(2.1).setDepth(1100);
    this.boss.body.setSize(26,24).setOffset(11,26);this.boss.setData({hp:420,maxHp:420,phase:1,attackAt:0,active:false});
    this.boss.setVisible(false);this.boss.body.enable=false;
    this.bossName=this.add.text(0,0,"",{fontFamily:"Georgia",fontSize:"14px",color:"#f2dfb6"}).setOrigin(.5).setScrollFactor(0).setVisible(false);
  }
  createActors(){
    this.mira=this.add.circle(370,970,15,0xd4a66f).setStrokeStyle(3,0x4c3a2a).setDepth(970).setInteractive();
    this.merchant=this.add.circle(455,1070,15,0x8db6a0).setStrokeStyle(3,0x344c3d).setDepth(1070).setInteractive();
    this.add.text(455,1040,"ОРЕН",{fontSize:"11px",color:"#d5e6c9",fontFamily:"Georgia"}).setOrigin(.5);
    this.add.text(370,940,"МИРА",{fontSize:"11px",color:"#f0d7a8",fontFamily:"Georgia"}).setOrigin(.5);
    this.chest=this.add.rectangle(570,1080,28,22,0x98683d).setStrokeStyle(3,0xd2ad69).setDepth(1080).setInteractive();
    this.add.text(570,1050,"СУНДУК",{fontSize:"10px",color:"#e0c995"}).setOrigin(.5);
    this.obelisk=this.add.rectangle(1540,590,26,70,0x657d77).setStrokeStyle(2,0xb3c3a2).setDepth(590).setInteractive();
    this.add.text(1540,540,"РУНА",{fontSize:"10px",color:"#c8d8ba"}).setOrigin(.5);
    this.portal=this.add.circle(2350,1470,42,0x8d9c67,.25).setStrokeStyle(4,0xb4d18c,.8).setDepth(1470).setInteractive();
    this.add.text(2350,1410,"ЗАПЕЧАТАННЫЕ ВРАТА",{fontSize:"11px",color:"#d5dcb8"}).setOrigin(.5);
  }
  createHud(){
    this.hud=this.add.container(0,0).setScrollFactor(0).setDepth(5000);
    const panel=this.add.rectangle(148,68,270,94,0x0c1712,.82).setStrokeStyle(1,0x65775d);
    this.hpText=this.add.text(24,30,"",{fontSize:"13px",color:"#f0d9c0"});
    this.xpText=this.add.text(24,54,"",{fontSize:"12px",color:"#c6d2b5"});
    this.moneyText=this.add.text(24,78,"",{fontSize:"12px",color:"#e6d39c"});
    this.hpTrack=this.add.rectangle(24,104,235,7,0x3b2421).setOrigin(0,0);
    this.hpBar=this.add.rectangle(24,104,235,7,0xb85e50).setOrigin(0,0);
    this.staminaTrack=this.add.rectangle(24,116,235,5,0x26372e).setOrigin(0,0);
    this.staminaBar=this.add.rectangle(24,116,235,5,0x9dbb79).setOrigin(0,0);
    this.hud.add([panel,this.hpText,this.xpText,this.moneyText,this.hpTrack,this.hpBar,this.staminaTrack,this.staminaBar]);
    const btn=(x,label,fn)=>{const r=this.add.rectangle(x,34,72,34,0x263a2d,.92).setStrokeStyle(1,0x82936f).setScrollFactor(0).setDepth(5100).setInteractive();const t=this.add.text(x,34,label,{fontSize:"11px",color:"#f0e7ce"}).setOrigin(.5).setScrollFactor(0).setDepth(5101);r.on("pointerdown",fn);return [r,t];};
    this.topButtons=[...btn(this.scale.width-310,"НАВЫКИ",()=>this.togglePanel("skills")),...btn(this.scale.width-230,"СУМКА",()=>this.togglePanel("inventory")),...btn(this.scale.width-150,"ЗАДАНИЯ",()=>this.togglePanel("quests")),...btn(this.scale.width-70,"КАРТА",()=>this.togglePanel("map"))];
    this.updateHud();
    this.createTouchControls();
    this.panelText=this.add.text(this.scale.width/2,this.scale.height/2,"",{fontFamily:"Georgia",fontSize:"16px",color:"#efe7cf",backgroundColor:"#101a14",padding:{x:22,y:18},align:"left",lineSpacing:8,wordWrap:{width:Math.min(420,this.scale.width-48)}}).setOrigin(.5).setScrollFactor(0).setDepth(6000).setVisible(false).setInteractive();
    this.panelText.on("pointerdown",()=>this.closePanel());
    this.panelButtons=this.add.container(0,0).setScrollFactor(0).setDepth(6200);
    this.toast=this.add.text(this.scale.width/2,this.scale.height-78,"",{fontSize:"14px",color:"#f0dfb8",backgroundColor:"#17251c",padding:10}).setOrigin(.5).setScrollFactor(0).setDepth(6100).setAlpha(0);
    this.bossBar=this.add.text(this.scale.width/2,80,"",{fontSize:"14px",color:"#f2c7a6",backgroundColor:"#351e1b",padding:8}).setOrigin(.5).setScrollFactor(0).setDepth(5200).setVisible(false);
    this.scale.on("resize",()=>{this.cameras.main.setZoom(Math.min(1.15,this.scale.width/850));});
  }
  createTouchControls(){
    if(this.touchControls){this.touchControls.forEach(o=>o.destroy());}
    this.touchControls=[];
    const y=this.scale.height-88;
    const make=(x,yy,label,fn)=>{const c=this.add.circle(x,yy,27,0x26392e,.8).setStrokeStyle(2,0x8c9c7a).setScrollFactor(0).setDepth(5500).setInteractive();const t=this.add.text(x,yy,label,{fontSize:"12px",color:"#f2e8cc"}).setOrigin(.5).setScrollFactor(0).setDepth(5501);this.touchControls.push(c,t);c.on("pointerdown",fn);return c;};
    this.touch={up:false,down:false,left:false,right:false};
    const left=this.scale.width<560?62:86;
    const set=(k,v)=>this.touch[k]=v;
    [["up",left,y-48,"▲"],["down",left,y+18,"▼"],["left",left-36,y-15,"◀"],["right",left+36,y-15,"▶"]].forEach(([k,x,yy,l])=>{
      const c=make(x,yy,l,()=>set(k,true));c.on("pointerup",()=>set(k,false));c.on("pointerout",()=>set(k,false));
    });
    const right=this.scale.width-58;
    make(right-94,y,"УДАР",()=>this.attack());make(right-32,y-52,"ШАГ",()=>this.dodge());make(right-32,y+12,"МАГ",()=>this.cast());
    make(right-98,y-58,"БЛОК",()=>{this.blocking=true;this.time.delayedCall(500,()=>this.blocking=false);});
    if(!this.touchResizeBound){this.touchResizeBound=true;this.scale.on("resize",()=>{if(this.scene.isActive("World"))this.createTouchControls();});}
  }
  updateHud(){
    const p=this.state.player;
    this.hpText.setText("ЗДОРОВЬЕ  "+Math.ceil(p.hp)+"/"+p.maxHp);
    this.xpText.setText("УРОВЕНЬ "+p.level+"   •   ОПЫТ "+p.xp+"/"+(p.level*65));
    this.moneyText.setText("◈ "+p.gold+"   ◆ "+p.emeralds+"   ✧ "+p.diamonds);
    this.hpBar.width=235*Math.max(0,Math.min(1,p.hp/p.maxHp));
    this.staminaBar.width=235*Math.max(0,Math.min(1,p.stamina/100));
  }
  update(_,delta){
    if(!this.player||this.panel) return;
    const p=this.player,body=p.body; let vx=0,vy=0;
    if(this.cursors.left.isDown||this.keys.A.isDown||this.touch.left)vx--;
    if(this.cursors.right.isDown||this.keys.D.isDown||this.touch.right)vx++;
    if(this.cursors.up.isDown||this.keys.W.isDown||this.touch.up)vy--;
    if(this.cursors.down.isDown||this.keys.S.isDown||this.touch.down)vy++;
    const len=Math.hypot(vx,vy)||1; const speed=155;
    body.setVelocity(vx/len*speed,vy/len*speed);
    if(vx||vy){p.setFlipX(vx<0);p.setAngle(Math.sin(this.time.now/95)*2);}
    else {body.setVelocity(0,0);p.setAngle(0);}
    this.state.player.x=p.x;this.state.player.y=p.y;
    const now=this.time.now;
    for(const e of this.enemies) if(e.active) this.updateEnemy(e,now);
    if(this.boss.active&&this.boss.visible)this.updateBoss(now);
    if(this.state.player.stamina<100)this.state.player.stamina=Math.min(100,this.state.player.stamina+delta*.018);
    this.updateHud();
  }
  updateEnemy(e,now){
    const d=ENEMIES[e.getData("type")],dist=Phaser.Math.Distance.Between(e.x,e.y,this.player.x,this.player.y);
    if(dist<320)e.setData("alert",true);
    if(!e.getData("alert"))return;
    if(dist>d.range*.82){this.physics.moveToObject(e,this.player,d.speed);}
    else {e.body.setVelocity(0);if(now>e.getData("attackAt")){e.setData("attackAt",now+1800);this.telegraph(e.x,e.y);this.time.delayedCall(420,()=>{if(!e.active)return;const d2=Phaser.Math.Distance.Between(e.x,e.y,this.player.x,this.player.y);if(d2<d.range+30)this.damagePlayer(d.damage);});}}
    e.setDepth(e.y);
  }
  updateBoss(now){
    const b=this.boss,d=Phaser.Math.Distance.Between(b.x,b.y,this.player.x,this.player.y);
    if(d>90)this.physics.moveToObject(b,this.player,b.getData("phase")===1?58:86);else b.body.setVelocity(0);
    if(b.getData("hp")<b.getData("maxHp")*.5&&b.getData("phase")===1){b.setData("phase",2);b.setTint(0xd1a86e);this.showToast("Корневой Страж пробуждает древний жар!");}
    if(now>b.getData("attackAt")){b.setData("attackAt",now+(b.getData("phase")===1?2200:1450));this.telegraph(b.x,b.y,70);this.time.delayedCall(620,()=>{if(!b.active)return;if(Phaser.Math.Distance.Between(b.x,b.y,this.player.x,this.player.y)<(b.getData("phase")===1?105:145))this.damagePlayer(b.getData("phase")===1?18:25);});}
    this.bossName.setPosition(this.scale.width/2,112).setText("КОРНЕВОЙ СТРАЖ  •  "+Math.ceil(b.getData("hp"))+" / "+b.getData("maxHp"));
  }
  telegraph(x,y,r=38){
    const ring=this.add.circle(x,y,r,0xff6d45,.13).setStrokeStyle(3,0xff9a62,.9).setDepth(4000);
    this.tweens.add({targets:ring,scale:1.55,alpha:0,duration:450,onComplete:()=>ring.destroy()});
  }
  attack(){
    const now=this.time.now;if(now<this.attackAt||this.panel)return;this.attackAt=now+390;
    if(now>this.comboResetAt)this.comboStep=0;
    this.comboStep=(this.comboStep%3)+1;this.comboResetAt=now+1050;
    const multiplier=[1,1.25,1.65][this.comboStep-1];
    this.player.setTint(this.comboStep===3?0xffd18a:0xffe6b0);this.time.delayedCall(130,()=>this.player?.active&&this.player.clearTint());
    this.enemies.filter(e=>e.active&&Phaser.Math.Distance.Between(e.x,e.y,this.player.x,this.player.y)<88).forEach(e=>this.damageEnemy(e,Math.round((18+this.weaponBonus())*multiplier)));
    if(this.boss.visible&&Phaser.Math.Distance.Between(this.boss.x,this.boss.y,this.player.x,this.player.y)<118)this.damageBoss(Math.round((16+this.weaponBonus())*multiplier));
    if(this.comboStep===3)this.showToast("КОМБО · СИЛЬНЫЙ УДАР");
    this.soundFx(this.comboStep===3?260:180,.07,this.comboStep===3?"sawtooth":"square");
  }
  weaponBonus(){return (ITEMS[this.state.equipment.weapon]?.attack||0)+(this.state.player.skills?.power||0)*4;}
  damageEnemy(e,amount){
    e.setData("hp",e.getData("hp")-amount);e.setTint(0xffffff);this.time.delayedCall(100,()=>e.active&&e.clearTint());
    this.floatText(e.x,e.y-35,"-"+amount);
    if(e.getData("hp")<=0)this.killEnemy(e);
  }
  killEnemy(e){
    const d=ENEMIES[e.getData("type")],p=this.state.player;
    e.destroy();p.kills++;p.gold+=Phaser.Math.Between(...d.gold);if(Math.random()<.25)p.emeralds++;if(Math.random()<.05)p.diamonds++;
    this.gainXp(d.xp);
    if(e.getData("type")==="lurker"){this.state.progress.hunters=(this.state.progress.hunters||0)+1;this.checkQuest("quiet-roots");}
    if(Math.random()<.18){p.hp=Math.min(p.maxHp,p.hp+4);this.showToast("Найдено: Алый лист");this.state.inventory.push("redherb");}
    SaveSystem.save(this.state);
  }
  damageBoss(amount){
    this.boss.setData("hp",this.boss.getData("hp")-amount);this.floatText(this.boss.x,this.boss.y-70,"-"+amount);
    if(this.boss.getData("hp")<=0){this.boss.destroy();this.state.bossDefeated=true;this.state.player.gold+=120;this.state.player.emeralds+=4;this.state.inventory.push("rootkey");this.gainXp(250);this.showToast("Корневой Страж пал. Получен Корневой ключ.");this.bossBar.setVisible(false);SaveSystem.save(this.state);}
  }
  damagePlayer(amount){
    const p=this.state.player;if(this.time.now<p.invulnerableUntil||this.dodgeActive)return;
    const armor=ITEMS[this.state.equipment.armor]?.defense||0;
    const dmg=this.blocking?Math.max(1,Math.floor(amount*.18)):Math.max(1,amount-armor);
    p.hp=Math.max(0,p.hp-dmg);p.invulnerableUntil=this.time.now+650;this.player.setTint(0xd85b51);this.time.delayedCall(220,()=>this.player?.active&&this.player.clearTint());
    this.floatText(this.player.x,this.player.y-42,"-"+dmg);this.soundFx(90,.12,"sawtooth");
    if(p.hp<=0){p.hp=p.maxHp;p.x=370;p.y=970;this.player.setPosition(370,970);p.gold=Math.floor(p.gold*.85);this.showToast("Вы потеряли сознание. Часть золота осталась в чаще.");}
    SaveSystem.save(this.state);
  }
  dodge(){
    if(this.time.now<this.dodgeAt||this.state.player.stamina<22)return;
    this.dodgeAt=this.time.now+850;this.state.player.stamina-=22;this.dodgeActive=true;
    const v=this.player.body.velocity;const dir=new Phaser.Math.Vector2(v.x,v.y).normalize();
    if(dir.length()===0)dir.set(1,0);
    this.player.body.setVelocity(dir.x*440,dir.y*440);this.player.setAlpha(.55);
    this.time.delayedCall(240,()=>{this.dodgeActive=false;this.player.setAlpha(1);this.player.body.setVelocity(0,0);});
  }
  cast(){
    if(this.state.player.stamina<35){this.showToast("Недостаточно выносливости");return;}
    this.state.player.stamina-=35;this.soundFx(520,.16,"sine");
    this.enemies.filter(e=>e.active&&Phaser.Math.Distance.Between(e.x,e.y,this.player.x,this.player.y)<155).forEach(e=>this.damageEnemy(e,28+(this.state.player.skills?.focus||0)*6));
    if(this.boss.visible&&Phaser.Math.Distance.Between(this.boss.x,this.boss.y,this.player.x,this.player.y)<170)this.damageBoss(30+(this.state.player.skills?.focus||0)*6);
    const wave=this.add.circle(this.player.x,this.player.y,22,0x9de3bc,.25).setDepth(4000);
    this.tweens.add({targets:wave,scale:7,alpha:0,duration:450,onComplete:()=>wave.destroy()});
  }
  interact(){
    const p=this.player;
    if(Phaser.Math.Distance.Between(p.x,p.y,this.merchant.x,this.merchant.y)<90){this.openShop();return;}
    if(Phaser.Math.Distance.Between(p.x,p.y,this.mira.x,this.mira.y)<85){if(this.state.quests["first-light"]!=="complete"){this.state.quests["first-light"]="complete";this.state.player.gold+=20;this.gainXp(35);this.showToast("Мира: «Свет не исчез. Он просто стал тише.» • Задание выполнено");}else this.showToast("Мира: «Береги огонь. Он помнит дорогу домой.»");}
    else if(Phaser.Math.Distance.Between(p.x,p.y,this.chest.x,this.chest.y)<75){
      if(!this.state.opened.includes("camp-chest")){this.state.opened.push("camp-chest");this.state.inventory.push("sunshard");this.state.player.gold+=25;this.showToast("Сундук открыт: Осколок тихого солнца и 25 золота.");this.chest.setFillStyle(0x4d4934);}else this.showToast("Сундук пуст.");
    } else if(Phaser.Math.Distance.Between(p.x,p.y,this.obelisk.x,this.obelisk.y)<85){
      if(this.state.quests["old-song"]!=="complete"){this.state.quests["old-song"]="complete";this.state.inventory.push("sunshard");this.gainXp(55);this.showToast("Руны вспыхнули. Вы услышали песню древнего камня.");}else this.showToast("Руны тихо мерцают. Их песня уже вплетена в память.");
    } else if(Phaser.Math.Distance.Between(p.x,p.y,WORLD.boss.x,WORLD.boss.y)<260){
      if(!this.state.bossDefeated){this.boss.setVisible(true);this.boss.body.enable=true;this.boss.setData("active",true);this.bossBar.setVisible(true);this.bossName.setVisible(true);this.showToast("Корневой Страж: «Ты принёс сюда последний свет…»");}
      else this.showToast("Древние корни наконец умолкли.");
    } else if(Phaser.Math.Distance.Between(p.x,p.y,this.portal.x,this.portal.y)<95){
      if(this.state.bossDefeated){SaveSystem.save(this.state);this.scene.start("Dungeon");return;}
      else this.showToast("Врата запечатаны. Сначала победите Корневого Стража.");
    } else this.showToast("Здесь пока нечего исследовать.");
    SaveSystem.save(this.state);this.updateHud();
  }
  gainXp(amount){
    const p=this.state.player;p.xp+=amount;
    while(p.xp>=p.level*65){p.xp-=p.level*65;p.level++;p.skillPoints=(p.skillPoints||0)+1;p.maxHp+=12;p.hp=p.maxHp;this.showToast("Новый уровень: "+p.level+" • Получено очко навыка");}
    this.updateHud();
  }
  checkQuest(id){
    if(id==="quiet-roots"&&(this.state.progress.hunters||0)>=3){this.state.quests[id]="complete";this.state.player.emeralds++;this.gainXp(65);this.showToast("Задание выполнено: Тишина под корнями");}
  }
  floatText(x,y,text){const t=this.add.text(x,y,text,{fontSize:"16px",fontStyle:"bold",color:"#f5d6a5",stroke:"#271e18",strokeThickness:3}).setDepth(6000);this.tweens.add({targets:t,y:y-38,alpha:0,duration:650,onComplete:()=>t.destroy()});}
  showToast(text){if(!this.toast)return;this.toast.setText(text).setAlpha(1);this.tweens.killTweensOf(this.toast);this.tweens.add({targets:this.toast,alpha:0,delay:2600,duration:500});}
  soundFx(freq,duration,type){try{const ctx=this.sound.context,osc=ctx.createOscillator(),gain=ctx.createGain();osc.type=type;osc.frequency.value=freq;gain.gain.value=.035;osc.connect(gain);gain.connect(ctx.destination);osc.start();gain.gain.exponentialRampToValueAtTime(.001,ctx.currentTime+duration);osc.stop(ctx.currentTime+duration);}catch{/* audio may be unavailable until gesture */}}
  clearPanelButtons(){this.panelButtons?.removeAll(true);}
  addPanelButton(label,y,fn){
    const w=Math.min(340,this.scale.width-70),x=this.scale.width/2;
    const r=this.add.rectangle(x,y,w,38,0x2a4031,.98).setStrokeStyle(1,0x71896b).setScrollFactor(0).setDepth(6201).setInteractive();
    const t=this.add.text(x,y,label,{fontSize:"13px",color:"#efe5cb",fontFamily:"Georgia",align:"center",wordWrap:{width:w-16}}).setOrigin(.5).setScrollFactor(0).setDepth(6202);
    r.on("pointerdown",fn);this.panelButtons.add([r,t]);
  }
  renderSkills(){
    this.panel="skills";this.panelText.setVisible(false);this.clearPanelButtons();
    const p=this.state.player;p.skills ||= {power:0,vitality:0,focus:0};p.skillPoints ||= 0;
    this.panelText.setText("ДРЕВО НАВЫКОВ\n\nОчки развития: "+p.skillPoints+"\nВыбери путь, который определит твой стиль боя.").setVisible(true);
    const skills=[
      {id:"power",name:"Сила клинка",desc:"+4 физического урона за ранг",max:5},
      {id:"vitality",name:"Живучесть",desc:"+15 максимального здоровья за ранг",max:5},
      {id:"focus",name:"Тихий свет",desc:"+6 магического урона за ранг",max:5}
    ];
    skills.forEach((sk,i)=>{
      const rank=p.skills[sk.id]||0;
      this.addPanelButton(sk.name+" · "+rank+"/"+sk.max+" · "+sk.desc,this.scale.height/2-35+i*50,()=>{
        if(p.skillPoints<1||rank>=sk.max){this.showToast(rank>=sk.max?"Навык развит полностью.":"Нет очков развития.");return;}
        p.skillPoints--;p.skills[sk.id]=rank+1;
        if(sk.id==="vitality"){p.maxHp+=15;p.hp+=15;}
        SaveSystem.save(this.state);this.updateHud();this.renderSkills();
        this.showToast("Развит навык: "+sk.name);
      });
    });
    this.addPanelButton("ЗАКРЫТЬ",this.scale.height/2+145,()=>this.closePanel());
  }
  openShop(){
    this.panel="shop";this.panelText.setVisible(false);this.clearPanelButtons();
    this.panelText.setText("ЛАВКА ОРЕНА\\n\\nТовары проверены дорогой. Покупки не возвращаются.").setVisible(true);
    const offers=[
      {id:"redherb",label:"Алый лист · 18 золота",cost:18,currency:"gold"},
      {id:"ashblade",label:"Клинок дозорного · 55 золота",cost:55,currency:"gold"},
      {id:"mosscoat",label:"Плащ следопыта · 48 золота",cost:48,currency:"gold"},
      {id:"sunshard",label:"Осколок тихого солнца · 2 изумруда",cost:2,currency:"emeralds"}
    ];
    offers.forEach((o,i)=>this.addPanelButton(o.label,this.scale.height/2-55+i*45,()=>this.buyItem(o.id,o.cost,o.currency)));
    this.addPanelButton("ЗАКРЫТЬ",this.scale.height/2+145,()=>this.closePanel());
  }
  buyItem(id,cost,currency){
    const p=this.state.player;
    if((p[currency]||0)<cost){this.showToast(currency==="gold"?"Не хватает золота.":"Не хватает изумрудов.");return;}
    p[currency]-=cost;this.state.inventory.push(id);SaveSystem.save(this.state);this.updateHud();
    this.showToast("Куплено: "+ITEMS[id].name);
  }
  equipItem(id){
    const item=ITEMS[id];if(!item)return;
    const slot=item.type==="weapon"?"weapon":item.type==="armor"?"armor":item.type==="relic"?"relic":null;
    if(!slot){this.useItem(id);return;}
    this.state.equipment[slot]=id;SaveSystem.save(this.state);this.showToast("Экипировано: "+item.name);this.renderInventory();
  }
  useItem(id){
    const item=ITEMS[id];if(!item||item.type!=="consumable")return;
    const p=this.state.player;p.hp=Math.min(p.maxHp,p.hp+(item.heal||0));
    const index=this.state.inventory.indexOf(id);if(index>=0)this.state.inventory.splice(index,1);
    SaveSystem.save(this.state);this.updateHud();this.showToast("Использовано: "+item.name+" · здоровье "+Math.ceil(p.hp)+"/"+p.maxHp);this.renderInventory();
  }
  renderInventory(){
    this.panel="inventory";this.panelText.setVisible(false);this.clearPanelButtons();
    const eq=this.state.equipment;
    const lines=["СУМКА ПУТНИКА","Оружие: "+(ITEMS[eq.weapon]?.name||"нет"),"Броня: "+(ITEMS[eq.armor]?.name||"нет"),"Реликвия: "+(ITEMS[eq.relic]?.name||"нет"),"Выбери предмет, чтобы экипировать или использовать."];
    this.panelText.setText(lines.join("\\n")).setVisible(true);
    const items=this.state.inventory.slice(0,8);
    if(!items.length){this.addPanelButton("Сумка пуста",this.scale.height/2+12,()=>{});}
    items.forEach((id,i)=>{
      const item=ITEMS[id];if(!item)return;
      const label=item.name+" · "+(item.type==="consumable"?"ИСПОЛЬЗОВАТЬ":item.type==="quest"?"КВЕСТОВЫЙ ПРЕДМЕТ":"ЭКИПИРОВАТЬ");
      this.addPanelButton(label,this.scale.height/2-35+i*43,()=>this.equipItem(id));
    });
    this.addPanelButton("ЗАКРЫТЬ",this.scale.height/2+155,()=>this.closePanel());
  }
  togglePanel(kind){
    if(this.panel===kind){this.closePanel();return;}
    if(kind==="inventory"){this.renderInventory();return;}
    this.panel=kind;this.clearPanelButtons();
    let text="";
    if(kind==="quests")text="ЖУРНАЛ ПУТИ\\n\\n"+QUESTS.map(q=>q.title+" — "+(this.state.quests[q.id]==="complete"?"ВЫПОЛНЕНО":q.text)+(q.id==="quiet-roots"?" ("+(this.state.progress.hunters||0)+"/3)":"")).join("\\n\\n")+"\\n\\nНажмите на панель или ESC, чтобы закрыть.";
    if(kind==="skills"){this.renderSkills();return;}
    if(kind==="map")text="КАРТА ПЕПЕЛЬНОЙ ЧАЩИ\\n\\n✦ Вы — здесь, у лагеря Угасших.\\n≈ Ручей разделяет чащу на западную и восточную части.\\n◇ Рунический обелиск — восточнее переправы.\\n♜ Святилище Корней — северо-восток.\\n◎ Запечатанные врата — на юго-востоке.\\n\\nНеизведанные тропы скрыты туманом.";
    this.panelText.setText(text).setVisible(true);
  }
  closePanel(){this.panel=null;this.panelText?.setVisible(false);this.clearPanelButtons();}
  autosave(){if(this.state){this.state.player.x=this.player.x;this.state.player.y=this.player.y;SaveSystem.save(this.state);}}
}
