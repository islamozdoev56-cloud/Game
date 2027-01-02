import Phaser from "phaser";

export class MenuScene extends Phaser.Scene {
  constructor() { super("Menu"); }
  create() {
    const { width, height } = this.scale;
    const bg = this.add.graphics();
    bg.fillGradientStyle(0x0b1713,0x0b1713,0x263b2d,0x101b16,1);
    bg.fillRect(0,0,width,height);
    for (let i=0;i<42;i++) {
      const x = Phaser.Math.Between(0,width), y = Phaser.Math.Between(0,height);
      this.add.circle(x,y,Phaser.Math.Between(1,3),0xc4d8a8,Phaser.Math.FloatBetween(.12,.55));
    }
    this.add.text(width/2,height*.22,"ЭХО ПОСЛЕДНЕГО СВЕТА",{
      fontFamily:"Georgia, serif",fontSize:Math.min(42,width*.055)+"px",color:"#e5dfc4",
      letterSpacing:4,stroke:"#17231a",strokeThickness:5
    }).setOrigin(.5);
    this.add.text(width/2,height*.31,"ПЕПЕЛЬНАЯ ЧАЩА",{fontFamily:"Georgia,serif",fontSize:"15px",color:"#9caf91",letterSpacing:7}).setOrigin(.5);
    this.add.text(width/2,height*.43,"«Когда погасли звёзды, лес научился помнить свет.»",{
      fontFamily:"Georgia,serif",fontSize:"16px",fontStyle:"italic",color:"#c1cbb1"
    }).setOrigin(.5);
    const button = (y,label,fn) => {
      const box=this.add.rectangle(width/2,y,250,48,0x293d30,.92).setStrokeStyle(1,0x9eae83).setInteractive({useHandCursor:true});
      const t=this.add.text(width/2,y,label,{fontFamily:"Georgia,serif",fontSize:"18px",color:"#f0e8ce"}).setOrigin(.5);
      box.on("pointerover",()=>box.setFillStyle(0x405b42)); box.on("pointerout",()=>box.setFillStyle(0x293d30));
      box.on("pointerdown",fn); t.setDepth(2);
    };
    button(height*.58,"Начать путь",()=>this.scene.start("World",{fresh:true}));
    button(height*.58+62,"Продолжить",()=>this.scene.start("World",{fresh:false}));
    this.add.text(width/2,height-34,"WASD / СТРЕЛКИ — движение   •   ПРОБЕЛ — удар   •   SHIFT — уклонение",{
      fontSize:"12px",color:"#81917d",fontFamily:"Arial"
    }).setOrigin(.5);
    this.input.keyboard?.on("keydown-ENTER",()=>this.scene.start("World",{fresh:false}));
  }
}
