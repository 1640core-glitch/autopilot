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
    '  float fC=PI*.34;',
    '  float fS=.55;',
    '  float fR=.4;',
    '  float hfS=fS*.5;',
    '  float fAd=mod(ang-fC+PI,TAU)-PI;',
    '',
    '  for(int i=0;i<8;i++){',
    '    float fi=float(i);',
    '    float hue;',
    '    if(i==0)hue=.02;else if(i==1)hue=.07;',
    '    else if(i==2)hue=.12;else if(i==3)hue=.33;',
    '    else if(i==4)hue=.48;else if(i==5)hue=.58;',
    '    else if(i==6)hue=.76;else hue=.88;',
    '    float ww=fS/8.;',
    '    float wC=-hfS+(fi+.5)*ww;',
    '    float wD=fAd-wC;',
    '    float edge=smoothstep(ww*.5+.003,ww*.5-.003,abs(wD));',
    '    float rI=smoothstep(.01,.05,dist);',
    '    float rO=smoothstep(fR+.005,fR-.05,dist);',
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
    '    val*=1.-.1*abs(wD)/(ww*.5);',
    '    float rN=dist/fR;',
    '    val*=.88+.12*sin(rN*PI);',
    '    hue+=(.5-rN)*.012;',
    '    float eDist=abs(wD)-.48*ww;',
    '    val+=exp(-eDist*eDist*12000.)*.25;',
    '    vec3 rgb=hsv2rgb(vec3(hue,clamp(sat,0.,1.),clamp(val,0.,1.)));',
    '    float a=edge*rM;',
    '    col+=rgb*a;',
    '    tA+=a*.82;',
    '  }',
    '',
    '  float arcM=smoothstep(hfS+.02,hfS-.03,abs(fAd));',
    '  float arcR=fR+.008;',
    '  float arcW=.003;',
    '  float arc=exp(-(dist-arcR)*(dist-arcR)/(2.*arcW*arcW))*arcM*.4;',
    '  col+=vec3(.8,.84,.93)*arc;',
    '  tA+=arc*.3;',
    '',
    '  float cG1=exp(-dist*15.)*.55;',
    '  float cG2=exp(-dist*45.)*1.;',
    '  float cB=smoothstep(.004,0.,dist);',
    '  col+=vec3(.9,.93,1.)*cG1;',
    '  col+=vec3(.97,.98,1.)*cG2;',
    '  col+=vec3(1.)*cB;',
    '  tA+=cG1+cG2+cB;',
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