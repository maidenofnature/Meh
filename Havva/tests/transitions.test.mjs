import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

const source=await readFile(new URL('../static/js/transitions.js',import.meta.url),'utf8');
const {JourneyController,sampleJourney,positionAtScroll}=await import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}`);
const anchors=[0,900,2000,2900,4100,5300];

test('Forward and reverse scroll keep adjacent state weights continuous and normalized',()=>{
  for(const direction of [1,-1])for(let j=0;j<=6000;j+=7){
    const scroll=direction===1?j:6000-j;
    const result=sampleJourney([0,1,2,3,4,5],positionAtScroll(anchors,scroll));
    assert(result.weights.every(weight=>Number.isFinite(weight)&&weight>=0&&weight<=1));
    assert(Math.abs(result.weights.reduce((sum,weight)=>sum+weight,0)-1)<1e-6);
    assert(result.weights.filter(weight=>weight>0).length<=2);
    assert(result.fragmentPhase>=0&&result.fragmentPhase<=1);
  }
});

test('A wheel fling cannot finish a shape handoff in one second at any frame rate',()=>{
  for(const fps of [30,60,120])for(const reverse of [false,true]){
    const start=reverse?1:0,target=reverse?0:1,controller=new JourneyController(start);
    let previous=start;
    for(let i=0;i<fps;i++){
      controller.update(target,1/fps);
      assert(Math.abs(controller.position-previous)<=.375/fps+1e-9);
      previous=controller.position;
    }
    assert(Math.abs(controller.position-start)<.38);
  }
});

test('Multi-chapter navigation changes the state while dissolved, then settles',()=>{
  const controller=new JourneyController(0);let previous=0,changed=false;
  for(let frame=0;frame<120;frame++){
    controller.update(5,1/60);
    if(Math.abs(controller.position-previous)>1){assert(controller.opacity<.001);changed=true;}
    assert(controller.opacity>=0&&controller.opacity<=1);previous=controller.position;
  }
  assert(changed);assert.equal(controller.position,5);assert.equal(controller.opacity,1);assert.equal(controller.pending,false);
});

test('Reduced motion reaches the requested state without a timed transition',()=>{
  const controller=new JourneyController(0);controller.update(5,1/60,true);
  assert.equal(controller.position,5);assert.equal(controller.opacity,1);assert.equal(controller.pending,false);
});
