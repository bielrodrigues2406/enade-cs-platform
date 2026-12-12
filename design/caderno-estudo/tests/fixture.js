// Injetado só pelo teste, depois da inicialização do site.
function resetForTest() {
  state = {answers:{},stars:[],drafts:{},cuts:{},notes:{},attempts:{},size:1}
}
function dispatchKey(key) {
  document.querySelector('h1').dispatchEvent(new KeyboardEvent('keydown',{key,bubbles:true}))
}
