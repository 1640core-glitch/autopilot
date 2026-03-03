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
    'float fbm(vec2 p){',
    '  float v=0.;float a=0.5;',
    '  for(int i=0;i<3;i++){v+=a*vnoise(p);p*=2.1;a*=0.5;}',
    '  return v;',
    '}',
    '',
    'void main(){',
    '  vec2 uv=(gl_FragCoord.xy-u_resolution*.5)/min(u_resolution.x,u_resolution.y);',
    '  float t=u_time;',
    '  vec2 ms=(u_mouse-.5)*0.03;',
    '  vec2 center=ms;',
    '  vec2 p=uv-center;',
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
    '  for(int i=0;i<8;i++){',
    '    float fi=float(i);',
    '    float baseAngle=fi/8.*TAU-PI*0.5+sin(t*0.04+fi*1.2)*0.03;',
    '    baseAngle+=ms.x*0.5+ms.y*0.3;',
    '    vec2 rayDir=vec2(cos(baseAngle),sin(baseAngle));',
    '    vec2 rayPerp=vec2(-rayDir.y,rayDir.x);',
    '',
    '    float along=dot(p,rayDir);',
    '    float perp=dot(p,rayPerp);',
    '',
    '    float rayLen=0.38+sin(t*0.06+fi*0.8)*0.04+fbm(vec2(fi*3.,t*0.08))*0.06;',
    '    float alongMask=smoothstep(0.,0.015,along)*smoothstep(rayLen+0.01,rayLen*0.7,along);',
    '',
    '    float coreW=0.0008+along*0.0015;',
    '    float coreLine=exp(-perp*perp/(2.*coreW*coreW));',
    '',
    '    float innerW=0.003+along*0.025;',
    '    float innerGlow=exp(-perp*perp/(2.*innerW*innerW));',
    '',
    '    float outerW=0.01+along*0.06;',
    '    float outerGlow=exp(-perp*perp/(2.*outerW*outerW));',
    '',
    '    float causticW=0.02+along*0.1;',
    '    float causticGlow=exp(-perp*perp/(2.*causticW*causticW));',
    '',
    '    float hue;',
    '    if(i==0) hue=hues[0]; else if(i==1) hue=hues[1];',
    '    else if(i==2) hue=hues[2]; else if(i==3) hue=hues[3];',
    '    else if(i==4) hue=hues[4]; else if(i==5) hue=hues[5];',
    '    else if(i==6) hue=hues[6]; else hue=hues[7];',
    '',
    '    float shimmer=vnoise(vec2(along*25.+t*0.4,fi*7.+t*0.15))*0.2;',
    '    float causticNoise=vnoise(vec2(along*12.-t*0.3+fi*5.,perp*40.))*0.15;',
    '',
    '    float perpNorm=abs(perp)/max(outerW,0.001);',
    '    float sat=mix(0.9,0.3,perpNorm*0.5);',
    '    float val=mix(1.,0.5,perpNorm*0.4);',
    '    val+=shimmer*alongMask*0.5;',
    '    sat=clamp(sat-causticNoise*0.1,0.2,1.);',
    '    val=clamp(val,0.,1.);',
    '',
    '    vec3 rayCol=hsv2rgb(vec3(hue,sat,val));',
    '',
    '    float whiteCore=coreLine*alongMask*0.7;',
    '    float colorInner=innerGlow*alongMask*0.5;',
    '    float colorOuter=outerGlow*alongMask*0.25;',
    '    float volumetric=causticGlow*alongMask*0.1;',
    '',
    '    col+=vec3(1.)*whiteCore;',
    '    col+=rayCol*colorInner;',
    '    col+=rayCol*colorOuter*0.8;',
    '    col+=rayCol*volumetric*0.5;',
    '',
    '    totalAlpha+=whiteCore+colorInner*0.8+colorOuter*0.5+volumetric*0.3;',
    '',
    '    float hueShift=0.03*sin(t*0.1+fi*2.);',
    '    float neighborHue=fract(hue+hueShift);',
    '    vec3 bleedCol=hsv2rgb(vec3(neighborHue,0.5,0.7));',
    '    float bleedW=0.025+along*0.12;',
    '    float bleed=exp(-perp*perp/(2.*bleedW*bleedW))*alongMask*0.04;',
    '    col+=bleedCol*bleed;',
    '    totalAlpha+=bleed*0.2;',
    '  }',
    '',
    '  float coreGlow=exp(-dist*18.)*0.5;',
    '  float coreBright=smoothstep(0.008,0.,dist)*0.8;',
    '  float coreRing=smoothstep(0.003,0.,abs(dist-0.012))*0.15;',
    '  col+=vec3(0.95,0.97,1.)*coreGlow;',
    '  col+=vec3(1.)*coreBright;',
    '  col+=vec3(0.9,0.92,0.95)*coreRing;',
    '  totalAlpha+=coreGlow+coreBright+coreRing;',
    '',
    '  float refractRing=smoothstep(0.004,0.,abs(dist-0.22-sin(t*0.07)*0.01));',
    '  float refractAngular=0.;',
    '  for(int i=0;i<8;i++){',
    '    float fi=float(i);',
    '    float a=fi/8.*TAU-PI*0.5;',
    '    float hue;',
    '    if(i==0) hue=hues[0]; else if(i==1) hue=hues[1];',
    '    else if(i==2) hue=hues[2]; else if(i==3) hue=hues[3];',
    '    else if(i==4) hue=hues[4]; else if(i==5) hue=hues[5];',
    '    else if(i==6) hue=hues[6]; else hue=hues[7];',
    '    float angDist=abs(mod(ang-a+PI,TAU)-PI);',
    '    float spot=exp(-angDist*angDist*40.)*refractRing;',
    '    col+=hsv2rgb(vec3(hue,0.6,0.8))*spot*0.2;',
    '    totalAlpha+=spot*0.15;',
    '  }',
    '',
    '  float alpha=clamp(totalAlpha,0.,1.);',
    '  alpha*=smoothstep(0.65,0.35,dist);',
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