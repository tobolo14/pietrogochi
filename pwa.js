// Installazione sulla Home e uso senza rete.
const b = document.getElementById('inst'), d = document.getElementById('idlg'); let ask = null;
const home = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
const ios = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
if (!home && ios) b.hidden = false;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; b.hidden = false; });
addEventListener('appinstalled', () => b.hidden = true);
b.onclick = async () => { if (!ask) return d.showModal(); ask.prompt(); await ask.userChoice; ask = null; b.hidden = !ios; };
document.getElementById('iok').onclick = () => d.close();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(e => console.warn('Senza rete non disponibile', e));
navigator.storage?.persist?.().catch(() => { });
