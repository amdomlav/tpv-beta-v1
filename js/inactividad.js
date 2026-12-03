/* TPV BETA V1 · Cierre de sesión por inactividad
   © 2026 Ángel Manuel Domínguez Lavado. Todos los derechos reservados.
   Si nadie toca la pantalla, el ratón o el teclado durante el tiempo límite, la sesión se cierra sola.
   Antes avisa con una cuenta atrás y un botón para seguir conectado.
   La última actividad se comparte entre pestañas y se comprueba también al volver a abrir la app. */
(function(){
  "use strict";
  const LIMITE = (Number((window.TPV_CONFIG || {}).minutosInactividad) || 5) * 60 * 1000;
  const AVISO = 30 * 1000;
  const CLAVE = "tpv_ultimaActividad";
  let ultima = leer() || Date.now();
  let guardadoEn = 0;
  let cerrando = false;

  function leer(){ try{ return Number(localStorage.getItem(CLAVE)) || 0; }catch(e){ return 0; } }
  function guardar(t){ try{ localStorage.setItem(CLAVE, String(t)); }catch(e){} }
  function conectado(){ return !!(typeof U !== "undefined" && U && U.user); }

  // Capa de aviso
  const capa = document.createElement("div");
  capa.className = "inactivo"; capa.hidden = true;
  capa.setAttribute("role", "alertdialog"); capa.setAttribute("aria-modal", "true"); capa.setAttribute("aria-labelledby", "inactivoTit");
  capa.innerHTML = `<div class="card stack">
      <h2 id="inactivoTit">¿Sigues ahí?</h2>
      <p>Por seguridad, la sesión se cerrará por inactividad en</p>
      <div class="cuenta" id="inactivoCuenta">30</div>
      <button type="button" class="btn" id="inactivoSeguir">Seguir conectado</button>
    </div>`;
  document.body.appendChild(capa);
  const cuenta = capa.querySelector("#inactivoCuenta");
  capa.querySelector("#inactivoSeguir").addEventListener("click", () => actividad(true));

  function actividad(forzar){
    if(cerrando) return;
    const ahora = Date.now();
    // Si la pestaña estuvo dormida más del límite, no vale reanimarla con un toque: se cierra
    if(conectado() && ahora - Math.max(ultima, leer()) >= LIMITE){ comprobar(); return; }
    ultima = ahora;
    if(forzar || ahora - guardadoEn > 5000){ guardar(ahora); guardadoEn = ahora; }
    if(!capa.hidden){ capa.hidden = true; }
  }

  function comprobar(){
    if(cerrando) return;
    if(!conectado()){ capa.hidden = true; return; }
    const ref = Math.max(ultima, leer()); // otra pestaña puede haber tenido actividad
    const quieto = Date.now() - ref;
    if(quieto >= LIMITE){
      cerrando = true; capa.hidden = true;
      if(typeof salir === "function") salir("inactividad");
      return;
    }
    if(quieto >= LIMITE - AVISO){
      cuenta.textContent = Math.max(1, Math.ceil((LIMITE - quieto) / 1000));
      if(capa.hidden){ capa.hidden = false; capa.querySelector("#inactivoSeguir").focus(); }
    } else if(!capa.hidden){
      capa.hidden = true;
    }
  }

  ["pointerdown", "keydown", "touchstart", "wheel"].forEach(ev =>
    document.addEventListener(ev, () => actividad(false), {capture: true, passive: true}));
  document.addEventListener("scroll", () => actividad(false), {capture: true, passive: true});
  document.addEventListener("visibilitychange", () => { if(!document.hidden) comprobar(); });
  window.addEventListener("focus", comprobar);
  setInterval(comprobar, 1000);

  // Al entrar con usuario y contraseña empieza a contar de cero
  if(typeof auth !== "undefined") auth.onAuthStateChanged(u => {
    if(!u){ capa.hidden = true; return; }
    // Sesión recuperada al abrir la app: si lleva más del límite sin uso, se cierra
    const previa = leer();
    if(previa && Date.now() - previa >= LIMITE){ comprobar(); return; }
    const ahora = Date.now(); ultima = ahora; guardar(ahora); guardadoEn = ahora;
  });
})();
