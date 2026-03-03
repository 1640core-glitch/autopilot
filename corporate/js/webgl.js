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
    'float caustic(vec2 p,float seed){',
    '  float s=0.;',
    '  for(int k=0;k<4;k++){',
    '    float fk=float(k);',
    '    float a=seed+fk*2.399;',
    '    vec2 d=vec2(cos(a),sin(a));',
    '    s+=sin(dot(p,d)*(5.5+fk*2.5)+seed*0.3);',
    '  }',
    '  s*=0.25;',
    '  return pow(0.5+0.5*sin(s*PI),2.5);',
    '}',
    '',
    'void main(){',
    '  vec2 uv=(gl_FragCoord.xy-u_resolution*.5)/min(u_resolution.x,u_resolution.y);',
    '  float t=u_time;',
    '  vec2 ms=(u_mouse-.5)*0.04;',
    '  vec2 p=uv-ms;',
    '  float dist=length(p);',
    '  float ang=atan(p.y,p.x);',
    '',
    '  float hues[8];',
    '  hues[0]=0.02;hues[1]=0.07;hues[2]=0.12;hues[3]=0.33;',
    '  hues[4]=0.48;hues[5]=0.58;hues[6]=0.76;hues[7]=0.88;',
    '',
    '  vec3 col=vec3(0.);',
    '  float totalAlpha=0.;',
    '',
    '  float envelope=smoothstep(0.72,0.06,dist)*exp(-dist*2.);',
    '',
    '  for(int i=0;i<8;i++){',
    '    float fi=float(i);',
    '    float hue;',
    '    if(i==0) hue=hues[0]; else if(i==1) hue=hues[1];',
    '    else if(i==2) hue=hues[2]; else if(i==3) hue=hues[3];',
    '    else if(i==4) hue=hues[4]; else if(i==5) hue=hues[5];',
    '    else if(i==6) hue=hues[6]; else hue=hues[7];',
    '',
    '    vec3 rgb=hsv2rgb(vec3(hue,0.72,0.86));',
    '',
    '    float focusAng=fi/8.*TAU-PI*.5;',
    '    focusAng+=sin(t*0.025+fi*1.1)*0.03;',
    '    focusAng+=ms.x*0.4+ms.y*0.25;',
    '',
    '    float dAng=fi/8.*TAU+t*0.012;',
    '    float dR=0.01+fi*0.004+sin(t*0.03+fi)*0.002;',
    '    vec2 disp=vec2(cos(dAng),sin(dAng))*dR;',
    '    float c=caustic(p+disp,t*0.08+fi*1.8);',
    '',
    '    float ad=abs(mod(ang-focusAng+PI,TAU)-PI);',
    '    float focus=0.18+0.82*exp(-ad*ad*2.8);',
    '    float causticI=c*focus*envelope;',
    '    col+=rgb*causticI*0.07;',
    '    totalAlpha+=causticI*0.04;',
    '',
    '    vec2 dir=vec2(cos(focusAng),sin(focusAng));',
    '    vec2 perp=vec2(-dir.y,dir.x);',
    '    float along=dot(p,dir);',
    '    float perpD=dot(p,perp);',
    '    float streamLen=0.42+vnoise(vec2(fi*2.1,t*0.05))*0.06;',
    '    float alongMask=smoothstep(0.,0.015,along)*smoothstep(streamLen,streamLen*0.6,along);',
    '',
    '    float nMod=vnoise(vec2(along*6.+fi*3.,t*0.06+fi*2.));',
    '    float baseW=0.002+along*0.025;',
    '    float w=baseW*(0.5+nMod*0.7);',
    '    float filament=exp(-perpD*perpD/(2.*w*w));',
    '',
    '    float coreW=0.0005+along*0.003;',
    '    float fCore=exp(-perpD*perpD/(2.*coreW*coreW));',
    '',
    '    col+=rgb*filament*alongMask*0.09;',
    '    col+=vec3(0.95,0.97,1.)*fCore*alongMask*0.06;',
    '    totalAlpha+=filament*alongMask*0.05+fCore*alongMask*0.04;',
    '  }',
    '',
    '  float glow=exp(-dist*15.)*0.35;',
    '  float bright=smoothstep(0.005,0.,dist)*0.5;',
    '  col+=vec3(0.94,0.96,1.)*glow;',
    '  col+=vec3(1.)*bright;',
    '  totalAlpha+=glow+bright;',
    '',
    '  float ringR=0.19+sin(t*0.04)*0.008;',
    '  float ring=smoothstep(0.005,0.,abs(dist-ringR))*0.1;',
    '  for(int i=0;i<8;i++){',
    '    float fi=float(i);',
    '    float hue;',
    '    if(i==0) hue=hues[0]; else if(i==1) hue=hues[1];',
    '    else if(i==2) hue=hues[2]; else if(i==3) hue=hues[3];',
    '    else if(i==4) hue=hues[4]; else if(i==5) hue=hues[5];',
    '    else if(i==6) hue=hues[6]; else hue=hues[7];',
    '    float a=fi/8.*TAU;',
    '    float ringAd=abs(mod(ang-a+PI,TAU)-PI);',
    '    float spot=exp(-ringAd*ringAd*22.);',
    '    col+=hsv2rgb(vec3(hue,0.5,0.65))*ring*spot;',
    '    totalAlpha+=ring*spot*0.06;',
    '  }',
    '',
    '  float alpha=clamp(totalAlpha,0.,1.);',
    '  alpha*=smoothstep(0.68,0.3,dist);',
    '',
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