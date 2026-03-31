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
    '    float rl;',
    '    if(i==0)rl=.62;else if(i==1)rl=.48;',
    '    else if(i==2)rl=.7;else if(i==3)rl=.55;',
    '    else if(i==4)rl=.58;else if(i==5)rl=.42;',
    '    else if(i==6)rl=.75;else rl=.38;',
    '    float ray=smoothstep(0.,.02,al);',
    '    float fade=smoothstep(rl,.05,al);',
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
    '  float bVis=smoothstep(front,front+.04,incAl)*smoothstep(.7,.12,incAl);',
    '  float bInt=.25+.5*smoothstep(.55,0.,incAl);',
    '  float bCW=.0015;',
    '  float bCore=exp(-incPd*incPd/(2.*bCW*bCW));',
    '  float bGW=bCW*5.;',
    '  float bGlow=exp(-incPd*incPd/(2.*bGW*bGW))*.15;',
    '  float bSW=bCW*14.;',
    '  float bScat=exp(-incPd*incPd/(2.*bSW*bSW))*.03;',
    '  float bShim=.96+.04*sin(t*.4+incAl*15.);',
    '  float bMask=bVis*bInt*bShim;',
    '  float bPulse=exp(-(incAl-front)*(incAl-front)/.002)*.12;',
    '  col+=vec3(.93,.94,.98)*bCore*bMask;',
    '  col+=vec3(.7,.74,.88)*bGlow*bMask;',
    '  col+=vec3(.5,.55,.7)*bScat*bMask;',
    '  col+=vec3(.95,.96,1.)*bPulse*bVis;',
    '  tA+=(bCore*.45+bGlow*.18+bScat*.05)*bMask+bPulse*bVis*.3;',
    '',
    '  float flash=exp(-(t-1.5)*(t-1.5)*8.)*.15*tBeam;',
    '  col+=vec3(.95,.96,1.)*flash*exp(-dist*12.);',
    '  tA+=flash*exp(-dist*12.)*.5;',
    '',
    '  float cStr=tBeam;',
    '  float cG1=exp(-dist*14.)*.3*cStr;',
    '  float cG2=exp(-dist*40.)*.5*cStr;',
    '  float cB=smoothstep(.003,0.,dist)*.7*cStr;',
    '  col+=vec3(.85,.88,.95)*cG1;',
    '  col+=vec3(.92,.94,1.)*cG2;',
    '  col+=vec3(1.)*cB;',
    '  tA+=cG1+cG2+cB;',
    '',
    '  vec2 refD=vec2(-1.,0.);',
    '  float refAl=-p.x;',
    '  float refPd=abs(p.y);',
    '  float refFront=mix(0.,.55,tRefract);',
    '  float refVis=smoothstep(0.,.02,refAl)*(1.-smoothstep(refFront-.03,refFront,refAl));',
    '  float refFade=smoothstep(.6,.08,refAl);',
    '  float rCW=.002;',
    '  float rCore=exp(-refPd*refPd/(2.*rCW*rCW));',
    '  float rGW=rCW*5.;',
    '  float rGlow=exp(-refPd*refPd/(2.*rGW*rGW))*.12;',
    '  float rSW=rCW*12.;',
    '  float rScat=exp(-refPd*refPd/(2.*rSW*rSW))*.025;',
    '  float rShim=.96+.04*sin(t*.35-refAl*12.);',
    '  float rMask=refVis*refFade*tRefract*rShim*.65;',
    '  col+=vec3(.9,.92,.98)*rCore*rMask;',
    '  col+=vec3(.7,.74,.88)*rGlow*rMask;',
    '  col+=vec3(.5,.55,.72)*rScat*rMask;',
    '  tA+=(rCore*.35+rGlow*.18+rScat*.06)*rMask;',
    '',
    '  float fC=PI*.22;',
    '  float fS=.5;',
    '  float fR=.38;',
    '  float hfS=fS*.5;',
    '',
    '  for(int i=0;i<8;i++){',
    '    float fi=float(i);',
    '    float hue;',
    '    if(i==0)hue=.02;else if(i==1)hue=.07;',
    '    else if(i==2)hue=.12;else if(i==3)hue=.33;',
    '    else if(i==4)hue=.48;else if(i==5)hue=.58;',
    '    else if(i==6)hue=.76;else hue=.88;',
    '',
    '    float bAng=fC-hfS+(fi+.5)/8.*fS;',
    '    bAng+=sin(t*.035+fi*.85)*.002*tSpec;',
    '    vec2 bd=vec2(cos(bAng),sin(bAng));',
    '    vec2 bp=vec2(-bd.y,bd.x);',
    '    float al=dot(p,bd);',
    '    float pr=dot(p,bp);',
    '',
    '    float reach=fR*smoothstep(0.,1.,tSpec+fi*.06);',
    '    float aM=smoothstep(0.,.03,al)*smoothstep(reach+.02,reach*.45,al);',
    '',
    '    float cW=.0012+al*.01;',
    '    float coreB=exp(-pr*pr/(2.*cW*cW));',
    '    float gW=.005+al*.04;',
    '    float glowB=exp(-pr*pr/(2.*gW*gW));',
    '',
    '    float pN=abs(pr)/max(gW,.001);',
    '    float sat=mix(.3,.08,clamp(pN,0.,1.));',
    '    float val=mix(.75,.35,clamp(pN*.5,0.,1.));',
    '    float sh=vnoise(vec2(al*15.+t*.1,fi*5.+t*.06));',
    '    val+=(sh-.5)*.04*aM;',
    '',
    '    vec3 rgb=hsv2rgb(vec3(hue,clamp(sat,.05,.5),clamp(val,0.,1.)));',
    '    vec3 wh=vec3(.92,.93,.97);',
    '    float a=aM*tSpec;',
    '    col+=wh*coreB*a*.18;',
    '    col+=rgb*glowB*a*.22;',
    '    tA+=(coreB*.2+glowB*.15)*a;',
    '  }',
    '',
    '  float arcAd=mod(ang-fC+PI,TAU)-PI;',
    '  float arcSprd=hfS*max(tSpec,.001);',
    '  float arcM=smoothstep(arcSprd+.01,arcSprd-.015,abs(arcAd))*tSpec;',
    '  float arcR=fR*tSpec+.005;',
    '  float arcW=.002;',
    '  float arc=exp(-(dist-arcR)*(dist-arcR)/(2.*arcW*arcW))*arcM*.15;',
    '  col+=vec3(.8,.82,.9)*arc;',
    '  tA+=arc*.1;',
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