export const clamp01=value=>Math.max(0,Math.min(1,value));
export function smootherstep(value) {
  const t=clamp01(value);return t*t*t*(t*(t*6-15)+10);
}

export function sampleJourney(anchors,scroll,output={weights:new Float32Array(6)}) {
  let index=0;
  for(let i=1;i<anchors.length;i++)if(scroll>=anchors[i])index=i;
  index=Math.min(5,index);
  const next=Math.min(5,index+1);
  const local=index===5?0:clamp01((scroll-anchors[index])/Math.max(1,anchors[next]-anchors[index]));
  const start=index===4?.6:.08,end=.98;
  const blend=index===5?0:smootherstep((local-start)/(end-start));
  output.weights.fill(0);output.weights[index]=1-blend;output.weights[next]+=blend;
  output.index=index;output.next=next;output.blend=blend;output.state=index+blend;
  const fragmentScroll=clamp01((scroll-anchors[4])/Math.max(1,anchors[5]-anchors[4]));
  output.fragmentPhase=smootherstep((fragmentScroll-.04)/.50);
  return output;
}

export function positionAtScroll(anchors,scroll) {
  let index=0;for(let i=1;i<anchors.length;i++)if(scroll>=anchors[i])index=i;
  return index>=5?5:index+clamp01((scroll-anchors[index])/Math.max(1,anchors[index+1]-anchors[index]));
}

export class JourneyController {
  constructor(position=0) {this.position=position;this.target=position;this.opacity=1;this.jump=null;}
  update(target,delta,immediate=false) {
    this.target=Math.max(0,Math.min(5,target));
    if(immediate){this.position=this.target;this.opacity=1;this.jump=null;return;}
    // A multi-chapter anchor jump dissolves deliberately, instead of racing
    // through every unrelated intermediate shape in a fraction of a second.
    if(!this.jump&&Math.abs(this.target-this.position)>1.4)this.jump={stage:'out',elapsed:0};
    if(this.jump) {
      this.jump.elapsed+=delta;
      const duration=this.jump.stage==='out'?.65:.85;
      const t=clamp01(this.jump.elapsed/duration);
      this.opacity=this.jump.stage==='out'?1-smootherstep(t):smootherstep(t);
      if(t===1) {
        if(this.jump.stage==='out'){this.position=this.target;this.jump={stage:'in',elapsed:0};}
        else{this.jump=null;this.opacity=1;}
      }
      return;
    }
    const local=this.position-Math.floor(this.position);
    // A full shape hand-off takes at least 2.4 seconds, even after a wheel fling.
    const maxRate=this.position>=4?(local>=.58?.38/2.4:.22):.9/2.4;
    const desired=(this.target-this.position)*(1-Math.exp(-3*delta));
    const step=Math.max(-maxRate*delta,Math.min(maxRate*delta,desired));
    this.position+=step;
    if(Math.abs(this.target-this.position)<.0001)this.position=this.target;
  }
  get pending(){return this.jump!==null||Math.abs(this.position-this.target)>.0001;}
}
