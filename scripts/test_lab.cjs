const assert = require('node:assert/strict');
const {ucb1}=require('../static/js/lab.js');
let count=0;
function check(name,fn){fn();count++;console.log('PASS',name);}
check('All untried arms have no finite score; first is explored',()=>{const r=ucb1([{count:0,mean:0},{count:0,mean:0}]);assert.equal(r.total,0);assert.equal(r.recommended,0);assert.equal(r.scores[0].score,null);});
check('Unseen arm takes priority over an observed high mean',()=>assert.equal(ucb1([{count:100,mean:1},{count:0,mean:0}]).recommended,1));
check('Total selections are derived and finite scores match the formula',()=>{const r=ucb1([{count:4,mean:.8},{count:6,mean:.3}]);assert.equal(r.total,10);assert.ok(Math.abs(r.scores[0].score-(.8+Math.sqrt(2*Math.log(10)/4)))<1e-12);});
check('Exploration can outweigh reward',()=>assert.equal(ucb1([{count:100,mean:.9},{count:1,mean:.1}]).recommended,1));
check('Equal scores use deterministic task order',()=>assert.equal(ucb1([{count:1,mean:.5},{count:1,mean:.5}]).recommended,0));
check('Negative, fractional, infinite, empty and out-of-range inputs reject',()=>{for(const a of [{count:-1,mean:0},{count:.5,mean:0},{count:10001,mean:0},{count:1,mean:NaN},{count:1,mean:Infinity},{count:1,mean:1.01}])assert.throws(()=>ucb1([a]),RangeError);assert.throws(()=>ucb1([]),RangeError);});
console.log(`${count} algorithm boundary checks passed.`);
