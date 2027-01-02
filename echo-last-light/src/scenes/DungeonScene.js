import Phaser from "phaser";
import { ITEMS } from "../data/content.js";
import { SaveSystem } from "../systems/save.js";

export class DungeonScene extends Phaser.Scene {
  constructor(){super("Dungeon");this.foes=[];this.attackAt=0;this.castAt=0;this.dodgeAt=0;this.trapClock=0;this.panel=false;}
  create(){
    this.state=SaveSystem.load();
    this.state.dungeon ||= {bossDefeated:false,chestOpened:false,trapCount:0};
    this.physics.world.setBounds(0,0,1800,1250);
    this.cameras.main.setBounds(0,0,1800,1250);
    this.drawDungeon();
    this.makeTexture("dungeonHero",0x536e59,0xd7c18e);
    this.player=this.physics.add.sprite(150,1040,"dungeonHero").setDepth(1100).setCollideWorldBounds(true);
    this.player.body.setSize(22,22).setOffset(13,25);
    this.physics.add.collider(this.player,this.walls);
    this.makeTexture("dungeonGuard",0x536f70,0xa6c8c0);
    this.makeTexture("dungeonWraith",0x584b70,0xb7a6df);
    this.foe(610,620,"dungeonGuard",58,9,55);
    this.foe(880,410,"dungeonWraith",44,11,82);
    this.foe(1130,760,"dungeonGuard",68,10,50);
    this.boss=this.physics.add.sprite(1480,300,"dungeonGuard").setScale(2.2).setDepth(1200);
    this.boss.body.setSize(25,24).setOffset(12,26);this.physics.add.collider(this.boss,this.walls);
    this.bossHp=260;this.bossPhase=1;this.bossAttackAt=0;this.bossActive=false;
    if(this.state.dungeon.bossDefeated){this.boss.destroy();this.boss=null;}
    this.cameras.main.startFollow(this.player,true,.08,.08);
    this.cameras.main.setZoom(Math.min(1.05,this.scale.width/900));
    this.cursors=this.input.keyboard.createCursorKeys();
    this.keys=this.input.keyboard.addKeys("W,A,S,D,SPACE,SHIFT,E,ESC");
    this.input.keyboard.on("keydown-SPACE",()=>this.attack());
    this.input.keyboard.on("keydown-SHIFT",()=>this.dodge());
    this.input.keyboard.on("keydown-E",()=>this.interact());
    this.input.keyboard.on("keydown-ESC",()=>this.closePanel());
    this.createHud();
    this.time.addEvent({delay:10000,loop:true,callback:()=>SaveSystem.save(this.state)});
    this.events.once("shutdown",()=>SaveSystem.save(this.state));
    this.toast("Затонувшее королевство • Коридоры помнят чужие шаги");
  }
  drawDungeon(){
    const g=this.add.graphics();
    this.walls=this.physics.add.staticGroup();
    g.fillStyle(0x182b2d);g.fillRect(0,0,1800,1250);
    for(let y=70;y<1210;y+=100)for(let x=70;x<1740;x+=100){
      g.fillStyle(((x+y)/100)%2?0x294244:0x233a3c,.8);g.fillRect(x,y,92,92);
      g.lineStyle(1,0x718c83,.12);g.strokeRect(x,y,92,92);
    }
    const wall=(x,y,w,h)=>{g.fillStyle(0x52615b);g.fillRect(x,y,w,h);g.lineStyle(4,0x8c9b8c,.45);g.strokeRect(x,y,w,h);const body=this.add.rectangle(x+w/2,y+h/2,w,h,0xffffff,0).setVisible(false);this.physics.add.existing(body,true);this.walls.add(body);};
    wall(0,0,1800,38);wall(0,1212,1800,38);wall(0,0,38,1250);wall(1762,0,38,1250);
    wall(420,230,38,400);wall(420,230,390,38);wall(810,230,38,190);
    wall(980,230,38,360);wall(980,590,340,38);
    wall(1320,590,38,320);wall(1320,230,38,150);
    this.add.text(900,90,"ЗАТОПЛЕННЫЕ ЧЕРТОГИ",{fontFamily:"Georgia",fontSize:"25px",color:"#c8d6c6",letterSpacing:5}).setOrigin(.5);
    this.add.text(210,1120,"ВХОД В ЧАЩУ",{fontSize:"12px",color:"#a8b8a5"}).setOrigin(.5);
    this.add.text(1480,170,"ЗАЛ ПРИЛИВА",{fontSize:"14px",color:"#c4d6c6"}).setOrigin(.5);
    for(let i=0;i<30;i++){
      const x=Phaser.Math.Between(70,1700),y=Phaser.Math.Between(70,1170);
      this.add.ellipse(x,y,Phaser.Math.Between(10,32),Phaser.Math.Between(5,14),0x6da2a0,.08);
    }
    this.exit=this.add.circle(150,1040,38,0x94c9b0,.18).setStrokeStyle(3,0x9cc8ae).setDepth(1000);
    this.chest=this.add.rectangle(1570,1030,48,34,0x9a7849).setStrokeStyle(3,0xd8bd83).setDepth(1030);
    this.add.text(1570,990,"СУНДУК ПРИЛИВА",{fontSize:"11px",color:"#e5d6b3"}).setOrigin(.5);
    this.traps=[
      {x:590,y:880,r:52,active:false},{x:840,y:820,r:48,active:false},
      {x:1130,y:430,r:55,active:false},{x:1450,y:760,r:60,active:false}
    ].map(t=>({...t,shape:this.add.circle(t.x,t.y,t.r,0xc45c50,.1).setStrokeStyle(2,0x9c7564,.5).setDepth(900)}));
  }
  makeTexture(key,body,accent){
    if(this.textures.exists(key))return;
    const g=this.make.graphics({x:0,y:0,add:false});
    g.fillStyle(0x0b1413,.45);g.fillEllipse(24,49,32,10);
    g.fillStyle(body);g.fillEllipse(24,29,25,30);g.fillStyle(accent);g.fillCircle(24,12,10);
    g.fillStyle(0xe4d6ae);g.fillCircle(20,11,2);g.fillCircle(28,11,2);
    g.fillStyle(0x343b37);g.fillRect(15,39,7,10);g.fillRect(27,39,7,10);
    g.generateTexture(key,48,54);g.destroy();
  }
  foe(x,y,key,hp,damage,speed){
    const e=this.physics.add.sprite(x,y,key).setDepth(y).setCollideWorldBounds(true);
    e.body.setSize(24,22).setOffset(12,26);this.physics.add.collider(e,this.walls);e.setData({hp,damage,speed,attackAt:0,alert:false});
    this.foes.push(e);return e;
  }
  createHud(){
    this.hud=this.add.container(0,0).setScrollFactor(0).setDepth(5000);
    this.hud.add(this.add.rectangle(145,40,270,58,0x0c1715,.9).setStrokeStyle(1,0x78918a));
    this.hp=this.add.text(24,22,"",{fontSize:"14px",color:"#f0d9c0"});this.hud.add(this.hp);
    const btn=(x,label,fn)=>{const r=this.add.circle(x,this.scale.height-62,29,0x263e3a,.9).setStrokeStyle(2,0x91aa9a).setScrollFactor(0).setDepth(5100).setInteractive();this.add.text(x,this.scale.height-62,label,{fontSize:"11px",color:"#f1ead6"}).setOrigin(.5).setScrollFactor(0).setDepth(5101);r.on("pointerdown",fn);};
    btn(this.scale.width-190,"УДАР",()=>this.attack());btn(this.scale.width-120,"ШАГ",()=>this.dodge());btn(this.scale.width-50,"СВЕТ",()=>this.cast());
    this.toastText=this.add.text(this.scale.width/2,this.scale.height-125,"",{fontSize:"13px",color:"#e5e0c9",backgroundColor:"#10201e",padding:9,align:"center"}).setOrigin(.5).setScrollFactor(0).setDepth(5200).setAlpha(0);
    this.panelText=this.add.text(this.scale.width/2,this.scale.height/2,"",{fontSize:"16px",color:"#eee5ce",backgroundColor:"#101c1a",padding:18,align:"center",wordWrap:{width:Math.min(400,this.scale.width-48)}}).setOrigin(.5).setScrollFactor(0).setDepth(5300).setVisible(false).setInteractive();
    this.panelText.on("pointerdown",()=>this.closePanel());
    this.updateHud();
  }
  updateHud(){
    const p=this.state.player;this.hp.setText("ЗДОРОВЬЕ "+Math.ceil(p.hp)+"/"+p.maxHp+"    УРОВЕНЬ "+p.level);
  }
  update(_,delta){
    if(this.panel)return;
    const p=this.player;let x=0,y=0;
    if(this.cursors.left.isDown||this.keys.A.isDown)x--;
    if(this.cursors.right.isDown||this.keys.D.isDown)x++;
    if(this.cursors.up.isDown||this.keys.W.isDown)y--;
    if(this.cursors.down.isDown||this.keys.S.isDown)y++;
    const len=Math.hypot(x,y)||1;p.body.setVelocity(x/len*155,y/len*155);
    if(x)p.setFlipX(x<0);
    const now=this.time.now;
    for(const e of this.foes){if(!e.active)continue;const d=Phaser.Math.Distance.Between(e.x,e.y,p.x,p.y);if(d<300)e.setData("alert",true);if(!e.getData("alert"))continue;
      if(d>45)this.physics.moveToObject(e,p,e.getData("speed"));else{e.body.setVelocity(0);if(now>e.getData("attackAt")){e.setData("attackAt",now+1700);this.warn(e.x,e.y,34);this.time.delayedCall(430,()=>{if(e.active&&Phaser.Math.Distance.Between(e.x,e.y,this.player.x,this.player.y)<72)this.hurt(e.getData("damage"));});}}
    }
    if(this.bossActive&&this.boss?.active)this.updateBoss(now);
    this.trapClock+=delta;if(this.trapClock>2600){this.trapClock=0;const trap=Phaser.Utils.Array.GetRandom(this.traps);trap.active=true;trap.shape.setFillStyle(0xd34f45,.42).setStrokeStyle(3,0xffa07a);this.warn(trap.x,trap.y,trap.r);this.time.delayedCall(900,()=>{if(!trap.active)return;if(Phaser.Math.Distance.Between(trap.x,trap.y,this.player.x,this.player.y)<trap.r+15){this.hurt(16);this.state.dungeon.trapCount++;}trap.active=false;trap.shape.setFillStyle(0xc45c50,.1).setStrokeStyle(2,0x9c7564,.5);});}
    this.foes.forEach(e=>{if(e.active)e.setDepth(e.y);});
  }
  updateBoss(now){
    const d=Phaser.Math.Distance.Between(this.boss.x,this.boss.y,this.player.x,this.player.y);
    if(d>95)this.physics.moveToObject(this.boss,this.player,this.bossPhase===1?60:92);else this.boss.body.setVelocity(0);
    if(this.bossHp<130&&this.bossPhase===1){this.bossPhase=2;this.boss.setTint(0x9e8dd0);this.toast("Хранитель пробуждает бездну!");}
    if(now>this.bossAttackAt){this.bossAttackAt=now+(this.bossPhase===1?2200:1350);this.warn(this.boss.x,this.boss.y,90);this.time.delayedCall(650,()=>{if(this.boss?.active&&Phaser.Math.Distance.Between(this.boss.x,this.boss.y,this.player.x,this.player.y)<(this.bossPhase===1?125:175))this.hurt(this.bossPhase===1?20:28);});}
  }
  warn(x,y,r){const ring=this.add.circle(x,y,r,0xff6952,.13).setStrokeStyle(3,0xff9a72).setDepth(3000);this.tweens.add({targets:ring,scale:1.55,alpha:0,duration:450,onComplete:()=>ring.destroy()});}
  attack(){
    if(this.panel||this.time.now<this.attackAt)return;this.attackAt=this.time.now+430;
    this.foes.filter(e=>e.active&&Phaser.Math.Distance.Between(e.x,e.y,this.player.x,this.player.y)<85).forEach(e=>this.hitFoe(e,22+(ITEMS[this.state.equipment.weapon]?.attack||0)));
    if(this.bossActive&&this.boss?.active&&Phaser.Math.Distance.Between(this.boss.x,this.boss.y,this.player.x,this.player.y)<120){this.bossHp-=22+(ITEMS[this.state.equipment.weapon]?.attack||0);this.toast("Хранитель глубины · "+Math.max(0,this.bossHp)+" здоровья");if(this.bossHp<=0)this.winBoss();}
  }
  hitFoe(e,damage){e.setData("hp",e.getData("hp")-damage);e.setTint(0xffffff);this.time.delayedCall(90,()=>e.active&&e.clearTint());if(e.getData("hp")<=0){e.destroy();this.state.player.gold+=Phaser.Math.Between(8,16);this.state.player.xp+=20;this.toast("Противник повержен · +20 опыта");SaveSystem.save(this.state);}}
  hurt(damage){
    const p=this.state.player;if(this.time.now<(p.invulnerableUntil||0)||this.dodgeActive)return;
    const armor=ITEMS[this.state.equipment.armor]?.defense||0;p.hp=Math.max(0,p.hp-Math.max(1,damage-armor));p.invulnerableUntil=this.time.now+650;this.player.setTint(0xd85b51);this.time.delayedCall(200,()=>this.player?.active&&this.player.clearTint());
    if(p.hp<=0){p.hp=p.maxHp;this.player.setPosition(150,1040);p.gold=Math.floor(p.gold*.9);this.toast("Течение вынесло вас ко входу. Потеряно 10% золота.");}
    SaveSystem.save(this.state);this.updateHud();
  }
  dodge(){if(this.time.now<this.dodgeAt||this.state.player.stamina<20)return;this.dodgeAt=this.time.now+900;this.state.player.stamina-=20;this.dodgeActive=true;const v=this.player.body.velocity;const dir=new Phaser.Math.Vector2(v.x,v.y).normalize();if(!dir.length())dir.set(1,0);this.player.body.setVelocity(dir.x*430,dir.y*430);this.time.delayedCall(240,()=>{this.dodgeActive=false;this.player.body.setVelocity(0,0);});}
  cast(){if(this.time.now<this.castAt||this.state.player.stamina<30)return;this.castAt=this.time.now+1800;this.state.player.stamina-=30;this.foes.filter(e=>e.active&&Phaser.Math.Distance.Between(e.x,e.y,this.player.x,this.player.y)<150).forEach(e=>this.hitFoe(e,32));if(this.bossActive&&this.boss?.active&&Phaser.Math.Distance.Between(this.boss.x,this.boss.y,this.player.x,this.player.y)<175){this.bossHp-=32;if(this.bossHp<=0)this.winBoss();}this.warn(this.player.x,this.player.y,55);}
  interact(){
    if(Phaser.Math.Distance.Between(this.player.x,this.player.y,this.chest.x,this.chest.y)<100){
      if(!this.state.dungeon.chestOpened){this.state.dungeon.chestOpened=true;this.state.inventory.push("tideheart");this.state.player.emeralds+=2;this.state.player.gold+=100;this.toast("Сундук прилива: Сердце глубины, 2 изумруда и 100 золота!");this.chest.setFillStyle(0x4c5149);}
      else this.toast("Сундук уже пуст.");
    }else if(Phaser.Math.Distance.Between(this.player.x,this.player.y,1480,300)<240){
      if(this.state.dungeon.bossDefeated)this.toast("Зал хранителя погрузился в тишину.");
      else{this.bossActive=true;this.toast("Хранитель глубины: «Верни то, что море забрало…»");}
    }else if(Phaser.Math.Distance.Between(this.player.x,this.player.y,this.exit.x,this.exit.y)<100){SaveSystem.save(this.state);this.scene.start("World",{fresh:false});}
    else this.toast("Камень холоден. Здесь нет ответа.");
    SaveSystem.save(this.state);
  }
  winBoss(){
    this.state.dungeon.bossDefeated=true;this.state.player.emeralds+=3;this.state.player.diamonds+=1;this.state.player.xp+=180;this.state.player.gold+=150;
    this.boss.destroy();this.bossActive=false;this.toast("Хранитель повержен! +3 изумруда, +1 алмаз, +150 золота.");SaveSystem.save(this.state);
  }
  closePanel(){this.panel=false;this.panelText.setVisible(false);}
  toast(message){if(!this.toastText)return;this.toastText.setText(message).setAlpha(1);this.tweens.killTweensOf(this.toastText);this.tweens.add({targets:this.toastText,alpha:0,delay:2600,duration:450});}
}
