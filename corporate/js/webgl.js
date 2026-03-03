(function() {
  var glCanvas = document.getElementById('webgl-canvas');
  if (!glCanvas) return;
  var gl = glCanvas.getContext('webgl', { alpha: true, premultipliedAlpha: false, antialias: true });
  if (!gl) return;

  var vertSrc = 'attribute vec2 a_position;void main(){gl_Position=vec4(a_position,0.,1.);}';

  var fragSrc = [
    'precision highp float;',
    'uniform vec2 u_resolution;',
    'uniform float u_time;',
    'uniform vec2 u_mouse;',
    '',
    '#define PI  3.14159265359',
    '#define TAU 6.28318530718',
    '',
    'vec3 hsv2rgb(vec3 c){',
    '  vec3 p=abs(fract(c.xxx+vec3(1.,2./3.,1./3.))*6.-3.);',
    '  return c.z*mix(vec3(1.),clamp(p-1.,0.,1.),c.y);',
    '}',
    '',
    'float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}',
    '',
    'float vnoise(vec2 p){',
    '  vec2 i=floor(p);vec2 f=fract(p);f=f*f*(3.-2.*f);',
    '  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),',
    '             mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);',
    '}',
    '',
    'void main(){',
    '  vec2 uv=(gl_FragCoord.xy-u_resolution*.5)/min(u_resolution.x,u_resolution.y);',
    '  float t=u_time;',
    '  vec2 ms=(u_mouse-.5)*.04;',
    '  vec2 p=uv-ms;',
    '  float dist=length(p);',
    '  float ang=atan(p.y,p.x);',
    '  vec3 col=vec3(0.);',
    '  float tA=0.;',
    '',
    '  float tBeam=smoothstep(0.,1.5,t);',
    '  float tRefract=smoothstep(1.2,2.0,t);',
    '  float tSpec=smoothstep(1.3,3.0,t);',
    '',
    '  for(int i=0;i<8;i++){',
    '    float fi=float(i);',
    '    float la;float st;',
    '    if(i==0){la=PI*.5;st=0.;}',
    '    else if(i==1){la=PI*.78;st=0.;}',
    '    else if(i==2){la=PI;st=0.;}',
    '    else if(i==3){la=-PI*.72;st=2.;}',
    '    else if(i==4){la=-PI*.5;st=0.;}',
    '    else if(i==5){la=-PI*.25;st=0.;}',
    '    else if(i==6){la=0.;st=1.;}',
    '    else{la=PI*.25;st=0.;}',
    '    la+=sin(t*.015+fi*1.7)*.006;',
    '    vec2 d=vec2(cos(la),sin(la));',
    '    vec2 n=vec2(-d.y,d.x);',
    '    float al=dot(p,d);',
    '    float pd=abs(dot(p,n));',
    '    float ray=smoothstep(0.,.02,al);',
    '    float fade=smoothstep(.75,.05,al);',
    '    float w=.0012+al*.0004;',
    '    float core=exp(-pd*pd/(2.*w*w));',
    '    float gw=w*7.;',
    '    float glow=exp(-pd*pd/(2.*gw*gw))*.2;',
    '    float dm=1.;',
    '    if(st>.5&&st<1.5){dm=step(.5,fract(al*22.));}',
    '    if(st>1.5){float pt=fract(al*16.);dm=step(pt,.42)+step(.58,pt)*step(pt,.68);}',
    '    float mask=ray*fade*dm;',
    '    col+=vec3(.9,.92,.97)*core*mask*.85;',
    '    col+=vec3(.55,.6,.75)*glow*mask;',
    '    tA+=(core*.55+glow*.25)*mask;',
    '  }',
    '',
    '  float incAng=-PI*.75;',
    '  vec2 incD=vec2(cos(incAng),sin(incAng));',
    '  vec2 incN=vec2(-incD.y,incD.x);',
    '  float incAl=dot(p,incD);',
    '  float incPd=abs(dot(p,incN));',
    '  float front=mix(.65,0.,tBeam);',
    '  float bVis=smoothstep(front,front+.06,incAl)*smoothstep(.7,.15,incAl);',
    '  float bInt=.4+.6*smoothstep(.6,0.,incAl);',
    '  float bw=.003;',
    '  float bCore=exp(-incPd*incPd/(2.*bw*bw));',
    '  float bgw=bw*8.;',
    '  float bGlow=exp(-incPd*incPd/(2.*bgw*bgw))*.3;',
    '  float bShim=.95+.05*sin(t*.5+incAl*12.);',
    '  float bMask=bVis*bInt*bShim;',
    '  float bPulse=exp(-(incAl-front)*(incAl-front)/.003)*.3;',
    '  col+=vec3(.95,.97,1.)*bCore*bMask;',
    '  col+=vec3(.7,.75,.9)*bGlow*bMask;',
    '  col+=vec3(1.)*bPulse*bVis;',
    '  tA+=(bCore*.7+bGlow*.3)*bMask+bPulse*bVis*.5;',
    '',
    '  float flash=exp(-(t-1.5)*(t-1.5)*5.)*.35*tBeam;',
    '  col+=vec3(1.)*flash*exp(-dist*8.);',
    '  tA+=flash*exp(-dist*8.);',
    '',
    '  float cStr=tBeam;',
    '  float cG1=exp(-dist*15.)*.55*cStr;',
    '  float cG2=exp(-dist*45.)*1.*cStr;',
    '  float cB=smoothstep(.004,0.,dist)*cStr;',
    '  col+=vec3(.9,.93,1.)*cG1;',
    '  col+=vec3(.97,.98,1.)*cG2;',
    '  col+=vec3(1.)*cB;',
    '  tA+=cG1+cG2+cB;',
    '',
    '  vec2 refD=vec2(-1.,0.);',
    '  vec2 refN=vec2(0.,1.);',
    '  float refAl=-p.x;',
    '  float refPd=abs(p.y);',
    '  float refFront=mix(0.,.6,tRefract);',
    '  float refVis=smoothstep(0.,.02,refAl)*(1.-smoothstep(refFront-.04,refFront,refAl));',
    '  float refFade=smoothstep(.65,.1,refAl);',
    '  float rw=.0025;',
    '  float rCore=exp(-refPd*refPd/(2.*rw*rw));',
    '  float rgw=rw*7.;',
    '  float rGlow=exp(-refPd*refPd/(2.*rgw*rgw))*.2;',
    '  float rShim=.95+.05*sin(t*.4-refAl*10.);',
    '  float rMask=refVis*refFade*tRefract*rShim*.7;',
    '  col+=vec3(.85,.88,.95)*rCore*rMask;',
    '  col+=vec3(.6,.65,.8)*rGlow*rMask;',
    '  tA+=(rCore*.4+rGlow*.2)*rMask;',
    '',
    '  float fC=PI*.34;',
    '  float fS=.55;',
    '  float fR=.4;',
    '  float hfS=fS*.5;',
    '  float fAd=mod(ang-fC+PI,TAU)-PI;',
    '  float curR=fR*tSpec;',
    '  float sT=max(tSpec,.001);',
    '',
    '  for(int i=0;i<8;i++){',
    '    float fi=float(i);',
    '    float hue;',
    '    if(i==0)hue=.02;else if(i==1)hue=.07;',
    '    else if(i==2)hue=.12;else if(i==3)hue=.33;',
    '    else if(i==4)hue=.48;else if(i==5)hue=.58;',
    '    else if(i==6)hue=.76;else hue=.88;',
    '    float ww=fS/8.;',
    '    float wOff=-hfS+(fi+.5)*ww;',
    '    float wC=wOff*sT;',
    '    float wwA=ww*sT;',
    '    float wD=fAd-wC;',
    '    wD+=sin(t*.04+fi*.9)*.003*tSpec;',
    '    float edge=smoothstep(wwA*.5+.003,wwA*.5-.003,abs(wD));',
    '    float rI=smoothstep(.01,.05,dist);',
    '    float rO=smoothstep(max(curR,.01)+.005,max(curR,.01)-.05,dist);',
    '    float rM=rI*rO;',
    '    float rf1=.5+.5*sin(dist*28.+fi*1.5+t*.08);',
    '    float rf2=.5+.5*sin(dist*48.+fi*2.5-t*.12);',
    '    float rf=rf1*.65+rf2*.35;',
    '    float sat=.7+rf*.18;',
    '    float val=.78+rf*.18;',
    '    float n1=vnoise(p*35.+vec2(fi*3.5,t*.03));',
    '    float n2=vnoise(p*72.+vec2(fi*7.,-t*.04));',
    '    val+=(n1-.5)*.1+(n2-.5)*.04;',
    '    val+=sin(dist*52.-t*.18+fi*1.8)*.06;',
    '    float safeHW=max(wwA*.5,.001);',
    '    val*=1.-.1*abs(wD)/safeHW;',
    '    float rN=dist/max(curR,.001);',
    '    val*=.88+.12*sin(rN*PI);',
    '    hue+=(.5-rN)*.012;',
    '    float eDist=abs(wD)-.48*wwA;',
    '    val+=exp(-eDist*eDist*12000.)*.25;',
    '    vec3 rgb=hsv2rgb(vec3(hue,clamp(sat,0.,1.),clamp(val,0.,1.)));',
    '    float a=edge*rM*tSpec;',
    '    col+=rgb*a;',
    '    tA+=a*.82;',
    '  }',
    '',
    '  float arcSprd=hfS*sT;',
    '  float arcM=smoothstep(arcSprd+.02,arcSprd-.03,abs(fAd))*tSpec;',
    '  float arcR=curR+.008;',
    '  float arcW=.003;',
    '  float arc=exp(-(dist-arcR)*(dist-arcR)/(2.*arcW*arcW))*arcM*.4;',
    '  col+=vec3(.8,.84,.93)*arc;',
    '  tA+=arc*.3;',
    '',
    '  float alpha=clamp(tA,0.,1.);',
    '  alpha*=smoothstep(.72,.28,dist);',
    '  gl_FragColor=vec4(col,alpha);',
    '}'
  ].join('\n');

  function createShader(type, src) {
    var s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      console.error(gl.getShaderInfoLog(s));
      gl.deleteShader(s);
      return null;
    }
    return s;
  }

  var vs = createShader(gl.VERTEX_SHADER, vertSrc);
  var fs = createShader(gl.FRAGMENT_SHADER, fragSrc);
  if (!vs || !fs) return;

  var prog = gl.createProgram();
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    console.error(gl.getProgramInfoLog(prog));
    return;
  }
  gl.useProgram(prog);

  var buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);

  var aP = gl.getAttribLocation(prog, 'a_position');
  gl.enableVertexAttribArray(aP);
  gl.vertexAttribPointer(aP, 2, gl.FLOAT, false, 0, 0);

  var uR = gl.getUniformLocation(prog, 'u_resolution');
  var uT = gl.getUniformLocation(prog, 'u_time');
  var uM = gl.getUniformLocation(prog, 'u_mouse');

  var mx = 0.5, my = 0.5;
  glCanvas.addEventListener('mousemove', function(e) {
    var r = glCanvas.getBoundingClientRect();
    mx = (e.clientX - r.left) / r.width;
    my = 1 - (e.clientY - r.top) / r.height;
  });

  function resize() {
    var d = Math.min(devicePixelRatio || 1, 2);
    var r = glCanvas.getBoundingClientRect();
    glCanvas.width = r.width * d;
    glCanvas.height = r.height * d;
    gl.viewport(0, 0, glCanvas.width, glCanvas.height);
  }
  resize();
  window.addEventListener('resize', resize);

  gl.enable(gl.BLEND);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

  var t0 = performance.now();
  (function loop() {
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(uR, glCanvas.width, glCanvas.height);
    gl.uniform1f(uT, (performance.now() - t0) * 0.001);
    gl.uniform2f(uM, mx, my);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    requestAnimationFrame(loop);
  })();
})();