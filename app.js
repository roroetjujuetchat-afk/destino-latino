'use strict';
const {weeks,words,verbs,months}=DL, by=id=>document.getElementById(id);
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clean=x=>String(x).toLocaleLowerCase().normalize('NFC').replace(/[¿?¡!.,;:“”«»]/g,'').replace(/[’‘]/g,"'").replace(/\s+/g,' ').trim();
const searchKey=x=>clean(x).normalize('NFD').replace(/\p{M}/gu,'');
const range=n=>Array.from({length:n},(_,i)=>i);
const idxWeek=d=>Math.min(51,Math.floor((d-1)/7)),level=w=>w<13?'A1':w<26?'A2':w<36?'B1':'Objectif B2';
const ends=[4,8,13,17,21,26,30,35,39,43,47,52];
const dayTypes=['Découvrir la scène','Comprendre à l’oreille','Construire une phrase','Reformuler','Écrire pour agir','Prendre la parole','Bilan de semaine'];
const names=['yo','tú','él / ella / usted','nosotros / nosotras','ellos / ellas / ustedes'];
const tenses=['Présent','Passé simple','Imparfait','Futur simple','Conditionnel','Subjonctif présent','Passé composé','Imparfait du subjonctif','Plus-que-parfait'];
const hints=['Conjugue selon le sujet. Vérifie le radical et la terminaison du présent.','Situe l’action dans un cadre passé délimité. Certaines premières et troisièmes personnes portent un accent écrit.','Décris l’arrière-plan ou une habitude passée. Les terminaisons régulières sont en -aba ou -ía.','Ajoute les terminaisons du futur au radical, parfois irrégulier.','Les terminaisons en -ía portent la marque de personne. Le radical est celui du futur.','Pars de la forme du subjonctif. Pour les verbes réguliers, la voyelle de terminaison change de série.','Conjugue haber au présent et conserve le participe invariable.','Pars de la troisième personne plurielle du passé simple, retire -ron puis ajoute -ra et la marque de personne.','Conjugue haber à l’imparfait et ajoute le participe invariable.'];
const fresh=()=>({version:3,current:1,done:{},steps:{},cards:{},drafts:{},checks:{},results:{},sessions:{},seconds:{},placement:null});
let s=fresh(), storageOK=true, legacyStatus='';
const finite=(x,min=0,max=1e14)=>Number.isFinite(x)&&x>=min&&x<=max;
const object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const safeMap=(x,pred)=>object(x)&&Object.entries(x).every(([k,v])=>!['__proto__','constructor','prototype'].includes(k)&&pred(v,k));
function validate(x){
 const dayKey=k=>/^\d+$/.test(k)&&+k>=1&&+k<=365;
 const rec=v=>object(v)&&Number.isInteger(v.score)&&Number.isInteger(v.total)&&finite(v.score,0,v.total)&&finite(v.total,1,100)&&typeof v.date==='string';
 return object(x)&&x.version===3&&Number.isInteger(x.current)&&finite(x.current,1,365)&&safeMap(x.done,(v,k)=>dayKey(k)&&typeof v==='string')&&safeMap(x.steps,(v,k)=>dayKey(k)&&Array.isArray(v)&&v.every(i=>Number.isInteger(i)&&finite(i,0,4)))&&safeMap(x.cards,(v,k)=>/^\d+$/.test(k)&&+k<4000&&object(v)&&finite(v.due)&&finite(v.interval,0,365)&&finite(v.streak)&&finite(v.lapses))&&safeMap(x.drafts,v=>typeof v==='string')&&safeMap(x.checks,v=>Array.isArray(v)&&v.every(i=>Number.isInteger(i)&&finite(i,0,3)))&&safeMap(x.results,rec)&&safeMap(x.seconds,(v,k)=>dayKey(k)&&finite(v))&&(x.placement===null||rec(x.placement))&&safeMap(x.sessions,v=>object(v)&&Array.isArray(v.questions)&&v.questions.length<=100&&v.questions.length>0&&v.questions.every(q=>object(q)&&typeof q.prompt==='string'&&typeof q.answer==='string'&&typeof q.why==='string'&&(!q.opts||Array.isArray(q.opts)&&q.opts.every(a=>typeof a==='string'))&&(q.word==null||Number.isInteger(q.word)&&finite(q.word,0,3999)))&&Array.isArray(v.responses)&&v.responses.length<=v.questions.length&&v.responses.every(r=>object(r)&&typeof r.ok==='boolean'&&typeof r.given==='string')&&typeof v.feedback==='boolean');
}
function convert(x){
 if(!object(x)||!Number.isInteger(x.week)||!finite(x.week,0,51)||!Number.isInteger(x.day)||!finite(x.day,0,6)||!object(x.done)||!object(x.cards)||!Array.isArray(x.tests)||!object(x.days))throw Error();
 const n=fresh();n.current=x.week*7+x.day+1;
 for(const [k,v] of Object.entries(x.done)){const m=k.match(/^(\d+)-(\d)$/);if(m&&+m[1]<52&&+m[2]<7&&v)n.done[+m[1]*7+(+m[2])+1]=String(v)}
 for(const [k,c] of Object.entries(x.cards)){const id=DL.legacy[k];if(id!=null&&c&&finite(c.due))n.cards[id]={due:c.due,interval:Math.min(365,Math.max(1,(c.due-Date.now())/86400000)),streak:finite(c.n)?c.n:0,lapses:0}}
 for(const [i,t] of x.tests.entries())if(t&&finite(t.score,0,t.total)&&finite(t.total,1,100)&&Number.isInteger(t.week))n.results['archive-'+(t.week+1)+'-'+i]={score:t.score,total:t.total,date:String(t.date||'V2')};
 if(Number.isInteger(x.placement)&&finite(x.placement,0,14))n.results['archive-initial-0']={score:x.placement,total:14,date:'V2'};n.seconds[n.current]=Object.values(x.days).filter(v=>finite(v)).reduce((a,b)=>a+b,0);return n;
}
try{const current=localStorage.getItem('destino-v3'),old=localStorage.getItem('destino-v2');if(current){const x=JSON.parse(current);if(!validate(x))throw Error();s=x}else if(old){s=convert(JSON.parse(old));legacyStatus='Progression V2 reprise.'}}catch{legacyStatus='Lecture de la sauvegarde locale impossible. Tu peux importer une copie depuis Progression.'}
let notifyTimer;
function notify(msg){by('notice').textContent=msg;clearTimeout(notifyTimer);notifyTimer=setTimeout(()=>by('notice').textContent='',4500)}
function save(){try{localStorage.setItem('destino-v3',JSON.stringify(s));storageOK=true}catch{storageOK=false;notify('Sauvegarde locale indisponible. Exporte ta progression depuis le menu Progression.')}}
const btn=(label,action,cl='')=>'<button class="'+cl+'" data-act="'+action+'">'+esc(label)+'</button>';
const link=(label,route,cl='btn secondary')=>'<a class="'+cl+'" href="#'+route+'">'+esc(label)+'</a>';
const route=()=>decodeURI(location.hash.slice(1)||'accueil');
const ids=w=>range(weeks[w].end-weeks[w].start).map(i=>weeks[w].start+i);
function sliceDay(d){const w=idxWeek(d),all=ids(w),i=(d-1)%7;return all.slice(Math.floor(i*all.length/7),Math.floor((i+1)*all.length/7))}
function perm(a,seed){a=[...a];let k=seed+12345;for(let i=a.length-1;i>0;i--){k=(Math.imul(1664525,k)+1013904223)>>>0;const j=k%(i+1);[a[i],a[j]]=[a[j],a[i]]}return a}
const meter=n=>'<div class="meter" aria-hidden="true"><i style="width:'+Math.min(100,n)+'%"></i></div>';
const title=(a,b)=>'<p class="eyebrow">'+esc(a)+'</p><h1>'+esc(b)+'</h1>';
const section=(a,b)=>'<section class="section"><h2>'+esc(a)+'</h2>'+b+'</section>';
const metrics=()=>[Object.keys(s.done).length,Object.keys(s.cards).length,Object.values(s.cards).filter(c=>c.due<=Date.now()).length];
const wordRow=id=>'<div class="word"><div><b lang="es">'+esc(words[id][0])+'</b>'+esc(words[id][1])+'</div>'+btn('Écouter','speakword/'+id,'light')+'</div>';
const overview=w=>[weeks[w].g[0],weeks[w].scene[5]].map(esc).join(' · ');
function home(){
 const d=s.current,w=idxWeek(d),u=weeks[w],[done,seen,due]=metrics();
 return '<div class="hero"><div>'+title('Semaine '+(w+1)+' / 52 · '+level(w),d===365?'Soutenance finale':u.title)+'<p>'+esc(d===365?'Défends ta recommandation devant un jury.':u.scene[5])+'</p><div class="row">'+link((s.steps[d]?.length?'Reprendre':'Ouvrir')+' la séance '+d,'jour/'+d,'btn')+(d<=7?link('Premiers pas · sons et nombres','debut',''):'')+'</div></div><img src="andes.webp" alt="Paysage illustré des Andes et village au bord d’un lac"></div>'+section('Ton carnet','<div class="grid"><div class="box"><div class="eyebrow">Parcours annuel</div><span class="number">'+done+'</span> / 365 séances'+meter(100*done/365)+link('Voir les semaines','parcours','')+'</div><div class="box"><div class="eyebrow">Révision espacée</div><span class="number">'+due+'</span> cartes dues<p class="muted">'+seen+' entrées travaillées</p>'+link('Ouvrir les révisions','revision','')+'</div><div class="box"><div class="eyebrow">Point de départ</div><h3>'+ (s.placement?'Diagnostic enregistré':'Test de niveau initial')+'</h3><p class="muted">Compréhension, grammaire et production.</p>'+link('Accéder au diagnostic','evaluation/initial','')+'</div></div>')+section('Cette semaine','<div class="grid"><div class="box">'+titleSmall(u.g[0])+esc(u.g[1])+'</div><div class="box">'+titleSmall('Atelier de conjugaison')+'21 verbes · 9 temps et modes<p>'+link('Consulter et pratiquer','verbes','')+'</p></div></div>');
}
const titleSmall=t=>'<h3>'+esc(t)+'</h3>';
function plan(){return title('Itinéraire','52 semaines de cours')+link('Premiers pas · alphabet, nombres et questions','debut')+'<label for="stage">Afficher un palier</label><select id="stage"><option value="">Tous les paliers</option>'+['A1','A2','B1','Objectif B2'].map(x=>'<option>'+x+'</option>').join('')+'</select><div id="weeklist" class="grid section">'+weekTiles('')+'</div>'+section('Jour 365',link('Soutenance et dossier final','jour/365'))}
function weekTiles(l){return weeks.map((u,w)=>l&&level(w)!==l?'':'<a class="box unit" href="#semaine/'+(w+1)+'"><span class="eyebrow">Semaine '+(w+1)+' · '+level(w)+'</span>'+titleSmall(u.title)+'<small>'+esc(u.g[0])+'</small></a>').join('')}
function week(w){const u=weeks[w];return title('Semaine '+(w+1)+' · '+level(w),u.title)+'<p>'+esc(u.scene[5])+'</p><div class="stack">'+dayTypes.map((t,i)=>{const d=w*7+i+1;return link((s.done[d]?'✓ ':'')+'Jour '+d+' · '+t,'jour/'+d,'box unit')}).join('')+'</div>'+section('Ressources','<div class="row">'+link('Cours de grammaire','cours/'+(w+1))+link('Lexique de la semaine','lexique/'+(w+1))+link('Examen hebdomadaire','evaluation/h'+(w+1))+'</div>')}
function grammar(w){const u=weeks[w];return '<div class="box narrow">'+titleSmall(u.g[0])+'<p>'+esc(u.g[1])+'</p><blockquote lang="es">'+esc(u.model)+'</blockquote><p>'+esc(u.fr)+'</p><p>'+esc(u.g[2])+'</p>'+btn('Écouter le modèle','model/'+w,'light')+'</div>'}
function dueIds(){return Object.keys(s.cards).map(Number).filter(id=>s.cards[id].due<=Date.now()).sort((a,b)=>s.cards[a].due-s.cards[b].due)}
function review(){const due=dueIds(),recent=Object.keys(s.cards).length;return title('Mémoire','Révisions espacées')+'<div class="box narrow"><p class="question">'+due.length+' carte'+(due.length>1?'s':'')+' à revoir</p><p>Une erreur ramène la carte dans 10 minutes. Après une réussite, tu règles la difficulté. Plusieurs rappels réussis allongent l’intervalle.</p>'+((due.length||s.sessions.revision)?btn(s.sessions.revision?'Reprendre la série':'Réviser jusqu’à 20 cartes','quiz/revision'):link('Découvrir les cartes de ma séance','jour/'+s.current))+'<p class="muted">'+recent+' cartes rencontrées sur 4 000.</p></div>'}
function lexicon(w){return title('Bibliothèque','Mots et expressions')+'<div class="row"><label>Rechercher <input id="findword" placeholder="Ex. alliage, aleación"></label><label>Semaine <select id="wordweek"><option value="-1">Toutes</option>'+weeks.map((u,i)=>'<option value="'+i+'" '+(w===i?'selected':'')+'>'+ (i+1)+' · '+esc(u.title)+'</option>').join('')+'</select></label><label>Contenu <select id="kind"><option value="-1">Tout</option><option value="0">Lexique de base</option><option value="1">Groupes à l’infinitif</option><option value="2">Phrases en contexte</option></select></label></div><div id="wordlist"></div>'}
let page=0;
function listWords(){const key=searchKey(by('findword').value),w=+by('wordweek').value,k=+by('kind').value;const matches=words.map((_,i)=>i).filter(i=>(w<0||words[i][2]===w)&&(k<0||words[i][3]===k)&&(!key||searchKey(words[i][0]+' '+words[i][1]).includes(key)));page=Math.max(0,Math.min(page,Math.ceil(matches.length/30)-1));by('wordlist').innerHTML='<p class="muted">'+matches.length+' résultats · page '+(page+1)+' / '+Math.max(1,Math.ceil(matches.length/30))+'</p>'+matches.slice(page*30,page*30+30).map(wordRow).join('')+'<div class="row">'+(page?btn('Précédent','page/-1','light'):'')+((page+1)*30<matches.length?btn('Suivant','page/1','light'):'')+'</div>'}
function verbPanel(){return title('Cahier de référence','Conjugaison')+'<div class="row"><label>Verbe <select id="verb">'+Object.keys(verbs).sort().map(v=>'<option>'+v+'</option>').join('')+'</select></label><label>Temps ou mode <select id="tense">'+tenses.map((v,i)=>'<option value="'+i+'">'+v+'</option>').join('')+'</select></label></div><div id="forms"></div>'+section('Espagnol d’Amérique latine','<div class="box narrow"><p><b>Tú, vos, usted.</b> Le parcours utilise tú pour une conversation familière et usted pour les échanges formels. Au pluriel, entraîne-toi avec ustedes. Dans une partie de l’Amérique du Sud, tu entendras aussi vos. En Argentine, par exemple, tú tienes et tú puedes correspondent à vos tenés et vos podés. À l’impératif, compare habla et hablá.</p><p>Reconnais les variantes sans supposer que tout un continent parle de la même façon. Pour le bus, tu peux entendre bus, autobús ou colectivo selon le lieu.</p><a href="https://www.rae.es/dpd/voseo" target="_blank" rel="noopener">RAE et ASALE · Voseo</a></div>')}
function showForms(){const v=by('verb').value,t=+by('tense').value;by('forms').innerHTML='<div class="box narrow"><p>'+esc(hints[t])+'</p><table><thead><tr><th>Personne</th><th>'+esc(v)+'</th></tr></thead><tbody>'+verbs[v][t].map((x,i)=>'<tr><td>'+names[i]+'</td><td lang="es">'+esc(x)+'</td></tr>').join('')+'</tbody></table><p>'+btn('M’entraîner sur ces formes','quiz/v-'+v+'-'+t)+'</p></div>'}
const finalScene=['El jurado evalúa dos soportes para una estación costera. El soporte ligero redujo la masa en un doce por ciento, pero todas sus mediciones se hicieron en interior. El segundo cuenta con datos de campo, aunque solo durante seis meses. Un proveedor propone cambiar también el recubrimiento. El jurado pide separar las variables y acordar de antemano un criterio de aceptación.','Quelle décision rendrait un nouvel essai interprétable ?','Isoler les variables et fixer le critère avant l’essai','Changer ensemble le matériau et le revêtement','Conclure sur la seule masse','Présente au jury une recommandation pour la station côtière. Annonce les limites de chaque dossier et négocie le critère d’acceptation.'];
const rubric=['J’ai répondu à la demande et donné des détails précis.','Mes phrases sont reliées et compréhensibles.','J’ai réutilisé la structure étudiée avec le bon sujet.','J’ai relu ou réécouté ma production et corrigé un point.'];
function production(key,prompt,oral=false,model=''){
 const val=s.drafts[key]||'',ck=s.checks[key]||[];
 return '<div class="box narrow"><p>'+esc(prompt)+'</p><label for="draft">'+(oral?'Notes de préparation et retour après écoute':'Ta production en espagnol')+'</label><textarea id="draft" data-key="'+key+'" maxlength="20000">'+esc(val)+'</textarea><small id="draftcount">'+countWords(val)+' mots · brouillon sauvegardé sur cet appareil</small>'+(oral?'<div class="section"><div class="row">'+btn('Enregistrer ma voix','record','light')+'<span id="recstatus" role="status"></span></div><div id="playback"></div><small>La piste reste disponible sur cet écran. Télécharge-la pour la conserver.</small></div>':'')+(model?'<details><summary>Repère pour comparer ma production</summary><p lang="es">'+esc(model)+'</p></details>':'')+'<fieldset><legend>Autoévaluation</legend>'+rubric.map((c,i)=>'<label><input type="checkbox" data-criterion="'+i+'" data-key="'+key+'" '+(ck.includes(i)?'checked':'')+'> '+esc(c)+'</label>').join('')+'</fieldset></div>';
}
const countWords=v=>v.trim()?v.trim().split(/\s+/).length:0;
const dayDirections=[
['Lis la scène. Repère qui parle, où a lieu l’échange et ce que veut la personne.','Présente la scène en trois phrases, puis pose une question au personnage.'],
['Écoute deux fois sans ouvrir la transcription. Note trois mots entendus, puis vérifie le sens.','Résume ce que tu as compris sans relire. Rejoue l’échange en changeant un détail.'],
['Repère le sujet et le verbe dans le modèle. Change la personne, puis reconstruis la phrase.','Produis trois exemples personnels. Explique à voix haute le choix d’une forme.'],
['Repère le sens principal et reformule-le avec d’autres mots. Vérifie que le sens reste stable.','Propose deux reformulations, une familière et une destinée à un enseignant.'],
['Prépare un message avec un destinataire et un objectif précis. Relis les accords et les temps.','Rédige un message à un camarade sur la mission. Pose une question qui appelle une réponse.'],
['Écoute le passage puis note seulement des mots-clés. Prépare deux tours de parole par rôle.','Joue les deux rôles, improvise une objection et réponds-y sans lire.'],
['Reprends tes erreurs avant de passer le bilan. Cite une forme corrigée et explique sa construction.','Explique à un nouvel étudiant ce que tu as appris et donne un exemple inédit.']];
function dayBlocks(d){const w=idxWeek(d),i=(d-1)%7,mi=ends.indexOf(w+1);
 if(d===365)return [['Préparation du dossier',5],['Compréhension finale',10],['Synthèse écrite',12],['Soutenance enregistrée',13],['Retour sur le dossier',5]];
 if(i===6)return [['Rappel actif',5],['Lexique du jour',8],['Examen hebdomadaire',12],[mi>=0?'Examen du mois '+(mi+1):'Reprise des erreurs',12],['Production et bilan',8]];
 return [['Rappel actif',5],['Lexique du jour',10],[['Lecture guidée','Compréhension orale','Grammaire appliquée','Traduction et reformulation','Atelier de rédaction','Préparation orale'][i],10],['Entraînement corrigé',10],[i===4?'Réécriture':'Expression personnelle',10]];
}
function day(d){const w=idxWeek(d),i=(d-1)%7,steps=s.steps[d]||[],blocks=dayBlocks(d);return title('Jour '+d+' / 365 · '+level(w),d===365?'Soutenance finale':dayTypes[i])+'<p>'+esc(d===365?finalScene[5]:weeks[w].scene[5])+'</p><div class="row"><span class="tag">45 minutes prévues</span>'+btn('Choisir cette séance','selectday/'+d,'light')+btn(running===d?'Mettre en pause':'Démarrer le chrono','timer/'+d,'light')+'</div><div class="stack section">'+blocks.map(([n,min],j)=>'<a class="box unit" href="#atelier/'+d+'/'+j+'"><span class="eyebrow">'+(steps.includes(j)?'✓ Terminé':'Activité '+(j+1))+' · '+min+' min</span>'+titleSmall(n)+'</a>').join('')+'</div><div class="section">'+(s.done[d]?'✓ Séance terminée. '+(d<365?link('Séance suivante','jour/'+(d+1)):''):steps.length===5?btn('Valider la séance','finish/'+d):'<p class="muted">'+steps.length+'/5 activités terminées.</p>')+'</div>'}
function sceneBlock(sc,listen,w){return '<div class="box narrow"><p>'+ (listen?'Écoute avant de déplier le texte. Relève les mots qui justifient ton choix.':'Lis le passage. Retrouve dans le texte l’indice qui justifie ta réponse.')+'</p>'+btn('Écouter le passage','audio/'+w,'light')+(listen?'<details><summary>Afficher la transcription</summary><blockquote lang="es">'+esc(sc[0])+'</blockquote></details>':'<blockquote lang="es">'+esc(sc[0])+'</blockquote>')+'</div>'}
function workshop(d,j){
 const w=idxWeek(d),i=(d-1)%7,u=weeks[w],sc=d===365?finalScene:u.scene,k='jour-'+d+'-'+j,mi=ends.indexOf(w+1);
 let body='';let required=null;
 const run=(key,label)=>{required=key;return '<p>'+link(s.results[key]?'Revoir le résultat':label,'evaluation/'+key)+'</p>'};
 if(d===365){
  if(j===0)body=sceneBlock(sc,false,'final')+production(k,'Relève les deux limites expérimentales et propose un critère mesurable.');
  if(j===1)body=run('final','Commencer l’épreuve cumulative');
  if(j===2)body=production(k,'Rédige une note de 160 à 200 mots. Distingue données établies, hypothèse, essai discriminant et décision.',false,sc[0]);
  if(j===3)body=production(k,sc[5]+' Parle trois minutes, puis réponds à la question « ¿Qué dato te haría cambiar de opinión? ».',true);
  if(j===4)body=production(k,'Relis ta première production et celle du jour. Cite deux progrès observables puis réécris la phrase qui reste la moins claire.');
 }else if(j===0){body='<div class="box"><p>Sans regarder, rappelle cinq expressions du dernier jour. Pour ta première séance, découvre ces cinq cartes. Les cartes arrivées à échéance passent en priorité.</p>'+btn('Lancer le rappel','quiz/r-'+d)+'</div>';required='r-'+d}
 else if(j===1){const block=sliceDay(d);body='<div class="box"><p>Lis les deux côtés puis cache la traduction avec ta main. Prononce chaque entrée et réutilise-en deux ensemble.</p>'+block.map(wordRow).join('')+'</div>'+run('l-'+d,'Vérifier ces cartes')}
 else if(i===6&&j===2)body=run('h'+(w+1),'Passer le bilan de la semaine');
 else if(i===6&&j===3&&mi>=0)body=run('m'+(mi+1),'Passer le bilan du mois');
 else if(j===2){
  body='<p>'+esc(dayDirections[i][0])+'</p>';
  if(i===2)body+=grammar(w);
  else if(i===4)body+=production(k,u.scene[5]+' Rédige un premier jet de '+(w<13?'30 à 45':w<26?'45 à 70':w<36?'70 à 100':'100 à 150')+' mots.');
  else body+=sceneBlock(sc,i===1||i===5,w)+(i===3?grammar(w):'');
 }else if(j===3&&i!==6){body=run('p-'+d,'Commencer les exercices');}
 else if(j===3){body=grammar(w)+production(k,'Repère une erreur dans ton dernier bilan. Écris ta réponse initiale, la correction et une phrase nouvelle.');}
 else body=production(k,dayDirections[i][1]+' '+sc[5]+(i===4?' Reprends le premier jet enregistré dans l’activité 3.':' Durée de parole visée : '+(w<13?'30 secondes':w<26?'1 minute':w<36?'2 minutes':'3 minutes')+'.'),i!==4,u.model)+(i===4&&s.drafts['jour-'+d+'-2']?'<details class="panel"><summary>Relire mon premier jet</summary><p>'+esc(s.drafts['jour-'+d+'-2'])+'</p></details>':'');
 if(w>=36&&i===5&&j===2){const id=w<40?0:w===40?1:w<44?2:w<47?3:w<50?4:5;body+=section('Dossier d’application',link(DL.dossiers[id][0],'evaluation/cas-'+(id+1)))}
 const b=dayBlocks(d)[j],allowed=!required||s.results[required];
 if(d<365&&j===4&&i!==4)body+=section('Relance de ton interlocuteur','<div class="box narrow"><p>Écoute cette question après ta première prise. Réponds sans relire le modèle.</p>'+btn('Écouter la relance','follow/'+w,'light')+'<details><summary>Lire la question</summary><p lang="es">'+esc(DL.transfer[w][4])+'</p></details></div>');return link('← Séance '+d,'jour/'+d,'')+title('Activité '+(j+1)+' · '+b[1]+' minutes',b[0])+body+'<div class="row section">'+(allowed?btn('Marquer l’activité terminée','step/'+d+'/'+j):'<span class="muted">Termine la série pour valider cette activité.</span>')+'</div>';
}
function q(prompt,answer,why,extra={}){return {prompt,answer,why,...extra}}
function lexical(id,mode,seed){
 const [es,fr,w,k,why]=words[id],side=mode===0?1:0,correct=words[id][side];
 const explanation=why||('Dans le thème « '+weeks[w].title+' », « '+es+' » signifie « '+fr+' ».');
 if(mode===2)return q('Écris en espagnol le groupe dicté.',es,explanation,{sound:es,word:id});
 if(mode===3)return q('Retrouve cette expression en espagnol : '+fr,es,explanation,{word:id,practice:true});
 const pool=perm(ids(w),seed).filter(n=>words[n][3]===k&&n!==id).map(n=>words[n][side]);
 const opts=[...new Set([correct,...pool])].slice(0,3);
 return q((mode===0?'Choisis le sens de « '+es+' ».':'Retrouve l’équivalent de « '+fr+' ».'),
 correct,explanation,{opts:perm(opts,seed+7),word:id});
}
function gap(w,seed){const g=weeks[w].g,a=g[3].match(/\[([^\]]+)\]/)[1];return q(g[3].replace('['+a+']','_____'),a,g[1]+' '+g[2],{opts:perm([a,g[4],g[5]],seed)})}
function transfer(w,seed){const [line,b,c,why]=DL.transfer[w],a=line.match(/\[([^\]]+)\]/)[1];return q(line.replace('['+a+']','_____'),a,why,{opts:perm([a,b,c],seed)})}
function reading(sc,seed,sound=false){const w=weeks.findIndex(u=>u.scene===sc);return q(sc[1],sc[2],w>=0?DL.explanations[w]:'Le passage justifie « '+sc[2]+' ». Relis ces indices : « '+sc[0]+' »',{opts:perm(sc.slice(2,5),seed),...(sound?{sound:sc[0]}:{text:sc[0]})})}
function conjug(v,t,p){return q('Conjugue « '+v+' » · '+tenses[t]+' · '+names[p],verbs[v][t][p],hints[t]+' Forme modèle : '+names[p]+' → '+verbs[v][t][p]+'.')}
function verbFor(w,seed){const group=w<4?['ser','tener','hablar','estudiar']:w<13?['vivir','comer','ir','estar','querer']:['medir','hacer','tener','venir','poder','escribir','decir','ser'];const t=w<16?0:w<18?1:w<21?2:w<23?0:w===23?6:w===24?3:w===25?4:w<35?5:[0,1,2,3,4,5,6,7,8][seed%9];return conjug(group[seed%group.length],t,seed%5)}
function reorder(w,seed){const a=weeks[w].model,tokens=a.replace(/[¿?¡!.,;]/g,'').split(/\s+/);return q('Remets les groupes dans l’ordre pour retrouver la phrase modèle.',a,weeks[w].fr+' '+weeks[w].g[1],{tiles:perm(tokens,seed),text:weeks[w].fr})}
function makeQuiz(key){
 if(key.startsWith('cas-')){const i=+key.slice(4)-1,a=DL.dossiers[i],w=[39,41,42,44,50,51][i];return [q(a[2],a[3],a[6],{text:a[1],opts:perm(a.slice(3,6),w)}),transfer(w,53+i),verbFor(w,43+i)]}
 if(key==='revision')return dueIds().slice(0,20).map((id,i)=>lexical(id,3,i+id));
 if(key.startsWith('v-')){const [,v,t]=key.split('-');return perm(range(5),+t).map(p=>conjug(v,+t,p))}
 if(key==='initial')return [0,5,10,12,16,19,21,24,26,29,30,34,41,44,47,49].map((w,i)=>i%4===0?reading(weeks[w].scene,i):i%4===1?gap(w,i):i%4===2?verbFor(w,29+i):lexical(weeks[w].start+3,1,i));
 if(key==='final')return [reading(finalScene,37,true),...([29,34,38,44,47,49].map((w,i)=>gap(w,i))),...([30,34,39,42,46,51].map((w,i)=>lexical(weeks[w].start+11,i%2,32+i))),conjug('hacer',7,3),conjug('medir',8,3)];
 if(/^[hm]\d+$/.test(key)){
  const month=key[0]==='m',n=+key.slice(1),end=month?ends[n-1]-1:n-1,start=month?(n===1?0:ends[n-2]):end,span=range(end-start+1).map(j=>start+j),sc=month?months[n-1].slice(1):weeks[end].scene;
  return [reading(sc,end+43,month||end%2===1),...perm(span.flatMap(ids),end+911).slice(0,month?8:5).map((id,i)=>lexical(id,i%2,i+33)),...perm(span,end+30).slice(0,3).map(w=>transfer(w,31+w)),verbFor(end,end+1),verbFor(end,end+3),reorder(end,7+end)];
 }
 const [type,num]=key.split('-'),d=+num,w=idxWeek(d),day=(d-1)%7,block=sliceDay(d);
 if(type==='r'){const arr=[...new Set([...dueIds(),...(d>1?sliceDay(d-1):block)])].slice(0,5);return arr.map((id,i)=>lexical(id,d===1?0:i%2,d+i))}
 if(type==='l')return block.map((id,i)=>lexical(id,(i+d)%2,d+i));
 return [day===1?reading(weeks[w].scene,d,true):day>=3?transfer(w,d):gap(w,d),verbFor(w,d),reorder(w,d),...perm(block,d).slice(0,4).map((id,i)=>lexical(id,day===1&&i===0?2:i%2,d+i)),...(day===1?[]:[reading(weeks[w].scene,d)])];
}
function keyOK(k){if(/^cas-[1-6]$/.test(k))return true;if(['initial','final','revision'].includes(k))return true;if(/^v-[a-z]+-[0-8]$/.test(k))return Object.hasOwn(verbs,k.split('-')[1]);const m=k.match(/^([hmlpr])-?(\d+)$/);return !!m&&(+m[2]>=1)&&(+m[2]<=({h:52,m:12,l:364,p:364,r:364}[m[1]]))}
const labelQuiz=k=>k.startsWith('cas-')?DL.dossiers[+k.slice(4)-1][0]:k==='initial'?'Test de niveau initial':k==='final'?'Épreuve finale':k==='revision'?'Révisions espacées':k[0]==='v'?'Atelier de conjugaison':k[0]==='h'?'Examen · semaine '+k.slice(1):k[0]==='m'?'Examen · mois '+k.slice(1):'Exercices · jour '+k.split('-')[1];
function dossierLinks(){return '<div class="grid">'+DL.dossiers.map((a,i)=>link(a[0],'evaluation/cas-'+(i+1),'box unit')).join('')+'</div>'}
function examHub(){return title('Évaluations','Examens et diagnostic')+'<div class="row">'+link('Test initial','evaluation/initial')+link('Épreuve finale','evaluation/final')+'</div>'+section('Dossiers longs · ingénierie',dossierLinks())+section('12 bilans mensuels','<div class="grid">'+months.map((m,i)=>link('Mois '+(i+1)+' · '+m[0],'evaluation/m'+(i+1),'box unit')).join('')+'</div>')+section('52 examens hebdomadaires','<div class="grid">'+weeks.map((u,i)=>link('S'+(i+1)+' · '+u.title,'evaluation/h'+(i+1),'box unit')).join('')+'</div>')}
function backToWork(k){
 const m=k.match(/^([rlp])-(\d+)$/);if(m)return link('Retour à l’activité','atelier/'+m[2]+'/'+({r:0,l:1,p:3}[m[1]]));
 if(k==='final')return link('Retour à la soutenance','atelier/365/1');
 if(k[0]==='h')return link('Retour à la semaine','atelier/'+(+k.slice(1)*7)+'/2');
 if(k[0]==='m')return link('Retour à la séance du bilan','atelier/'+(ends[+k.slice(1)-1]*7)+'/3');
 return link('Retour au carnet','accueil');
}
function placementNote(r){
 const bands=r.bands||[];if(bands.length!==4)return '';
 let passed=0;while(passed<4&&bands[passed]>=3)passed++;
 const suggested=[1,14,27,37,52][passed];return '<div class="feedback"><p>'+bands.map((n,i)=>['A1','A2','B1','B2'][i]+' : '+n+'/4').join(' · ')+'</p><p>Point de départ indicatif : semaine '+suggested+'. Un palier demande ici trois réponses attendues sur quatre, dans l’ordre des paliers. Confronte ce résultat à ta production libre.</p>'+link('Voir la semaine conseillée','semaine/'+suggested)+'</div>';
}
function evaluation(k){
 const z=s.sessions[k],r=s.results[k],isExam=/^[hm]\d+$/.test(k)||k==='initial'||k==='final';
 if(z){
 const index=z.responses.length-(z.feedback?1:0),item=z.questions[index];if(!item)return '<p>Série terminée.</p>'+backToWork(k);
 const resp=z.feedback?z.responses[index]:null;
 let h=title(labelQuiz(k),'Question '+(index+1)+' sur '+z.questions.length)+meter(100*index/z.questions.length)+'<div class="box narrow">'+(item.text?'<blockquote lang="es">'+esc(item.text)+'</blockquote>':'')+(item.sound?btn('Écouter','qsound','light')+'<details><summary>Transcription de secours</summary><p lang="es">'+esc(item.sound)+'</p></details>':'')+'<p class="question">'+esc(item.prompt)+'</p>';
 if(resp){
  h+='<div class="feedback" aria-live="polite"><b>'+(resp.ok?'Réponse correcte':'À reprendre')+'</b><p>Ta réponse : '+esc(resp.given||'Je ne sais pas')+'</p><p>Réponse attendue : <strong>'+esc(item.answer)+'</strong></p><p>'+esc(item.why)+'</p></div>';
  if(item.practice&&!resp.ok)h+='<p>Ta formulation était équivalente ? '+btn('Accepter ma variante','variant','light')+'</p>';
  h+=item.word!=null&&resp.ok?'<p>Comment as-tu retrouvé cette réponse ?</p><div class="row">'+btn('Avec difficulté','next/hard','light')+btn('Correctement','next/good')+btn('Facilement','next/easy','light')+'</div>':btn(index===z.questions.length-1?'Voir le résultat':'Question suivante','next/good');
 }else{
  if(item.opts)h+='<div class="choices">'+item.opts.map((v,i)=>btn(v,'choice/'+i,'option')).join('')+'</div>';
  else{if(item.tiles)h+='<div class="tabs">'+item.tiles.map((t,i)=>btn(t,'tile/'+i,'light')).join('')+btn('Effacer','untile','plain')+'</div>';h+='<form id="answerForm"><label for="answer">Ta réponse</label><input id="answer" lang="es" autocapitalize="off" autocomplete="off" spellcheck="false"> <button>Valider</button></form>'}
  h+=btn('Je ne sais pas','skip','plain');
 }
 return h+'</div>';
 }
 let h=title('Évaluation',labelQuiz(k));
 if(r){h+='<div class="box narrow"><p class="number">'+r.score+' / '+r.total+'</p><p>Dernier résultat · '+esc(r.date)+'</p>'+(k==='initial'?placementNote(r):'')+(r.errors?.length?'<details><summary>Revoir mes erreurs ('+r.errors.length+')</summary>'+r.errors.map(e=>'<p><b>'+esc(e.prompt)+'</b><br>'+esc(e.answer)+'<br><small>'+esc(e.why)+'</small></p>').join('')+'</details>':'')+'</div>'}
 else h+='<p class="narrow">'+(k==='initial'?'16 questions réparties entre A1 et B2, puis une prise de parole libre. Si tu débutes, « Je ne sais pas » est une réponse utile.':isExam?'Réponds aux questions de compréhension, de lexique et de grammaire. Complète ensuite la production libre et sa grille.':'Réponds avant de lire l’explication. Tu peux reprendre la série après une pause.')+'</p>';
 h+='<div class="row section">'+btn(r?'Refaire la série':'Commencer','quiz/'+k)+backToWork(k)+'</div>';
 if(k.startsWith('cas-')){const i=+k.slice(4)-1,a=DL.dossiers[i];h+=section('Dossier à analyser',sceneBlock([a[1]],false,'cas-'+i))+section('Argumenter en espagnol',production('dossier-'+i,a[7],true,a[8]))}
 if(isExam){const mission=k==='initial'?'Présente-toi. Explique ce que tu voudrais étudier. Si tu peux, raconte une expérience passée et défends une opinion.':k==='final'?finalScene[5]:k[0]==='h'?weeks[+k.slice(1)-1].scene[5]:months[+k.slice(1)-1][6];h+=section('Production libre · autoévaluation',production('exam-'+k,mission,true))}
 return h;
}
function startQuiz(k){if(!keyOK(k))return;if(!s.sessions[k]){const questions=makeQuiz(k);if(!questions.length){notify('Toutes tes cartes sont à jour.');return}s.sessions[k]={questions,responses:[],feedback:false};save()}if(route()==='evaluation/'+k)render();else location.hash='evaluation/'+k}
function currentQuiz(){const k=route().split('/')[1],z=s.sessions[k];return [k,z,z?.questions[z.responses.length-(z.feedback?1:0)]]}
function answer(given,skip=false){const [k,z,item]=currentQuiz();if(!z||z.feedback)return;const ok=!skip&&clean(given)===clean(item.answer);z.responses.push({given,ok});z.feedback=true;save();render()}
function schedule(id,ok,rating){const c=s.cards[id]||{due:0,interval:0,streak:0,lapses:0};if(ok&&c.streak>0&&c.due>Date.now())return;if(!ok){c.streak=0;c.lapses++;c.interval=10/1440}else{c.streak++;const mult={hard:1.35,good:2.25,easy:3.1}[rating]||2.25;c.interval=Math.min(365,Math.max(c.streak===1?(rating==='easy'?3:1):2,Math.round(c.interval*mult)))}c.due=Date.now()+c.interval*86400000;s.cards[id]=c}
function next(rating){const [k,z,item]=currentQuiz();if(!z?.feedback)return;const last=z.responses.at(-1);if(item.word!=null)schedule(item.word,last.ok,rating);z.feedback=false;if(z.responses.length===z.questions.length){const r={score:z.responses.filter(v=>v.ok).length,total:z.questions.length,date:new Date().toLocaleDateString('fr-FR'),errors:z.questions.filter((q,i)=>!z.responses[i].ok).map(({prompt,answer,why})=>({prompt,answer,why}))};if(k==='initial'){r.bands=range(4).map(n=>z.responses.slice(n*4,n*4+4).filter(x=>x.ok).length);s.placement=r}s.results[k]=r;delete s.sessions[k]}save();render()}
function historyPage(){const [done,seen,due]=metrics();return title('Carnet personnel','Ma progression')+'<div class="grid">'+[[done+' / 365','Séances terminées'],[Math.floor(Object.values(s.seconds).reduce((a,b)=>a+b,0)/60)+' min','Chrono cumulé'],[seen+' / 4 000','Cartes rencontrées'],[due,'Cartes dues']].map(([n,l])=>'<div class="box"><p class="number">'+n+'</p>'+l+'</div>').join('')+'</div>'+section('Sauvegarde','<div class="box narrow"><p>Les résultats, brouillons, cartes et séries en cours sont conservés dans ce navigateur. Transfère ta progression entre appareils avec un fichier JSON.</p><div class="row">'+btn('Exporter ma progression','export')+'<label class="btn secondary">Importer une copie <input type="file" id="import" accept=".json,application/json" style="width:12em"></label></div><p>'+esc(legacyStatus)+'</p></div>')+section('Derniers bilans',Object.entries(s.results).filter(([k])=>/^[hm]\d+$|^(initial|final|archive-.*)$/.test(k)).reverse().map(([k,r])=>'<div class="word"><span>'+esc(k.startsWith('archive-')?(k==='archive-initial-0'?'Diagnostic V2':'V2 · semaine '+k.split('-')[1]):labelQuiz(k))+' · '+esc(r.date)+'</span><b>'+r.score+'/'+r.total+'</b></div>').join('')||'<p>Les résultats de tes examens apparaîtront ici.</p>')+section('Installation et hors ligne','<div class="box narrow"><p id="offlineState"></p><p>Sur iPhone, ouvre l’adresse du site dans Safari, touche Partager puis Sur l’écran d’accueil. Sur ordinateur, ouvre le site dans Chrome ou Edge puis choisis l’installation dans le menu du navigateur.</p><p>La voix espagnole dépend du système. Une voix téléchargée sur ton appareil peut fonctionner hors connexion. Le microphone demande ton autorisation.</p></div>')}
let running=0,lastTick=Date.now(),sinceStore=0;
function tick(){const now=Date.now(),dt=(now-lastTick)/1000;lastTick=now;if(running&&!document.hidden&&dt>0&&dt<5){s.seconds[running]=(s.seconds[running]||0)+dt;sinceStore+=dt;if(sinceStore>=10){save();sinceStore=0}}drawClock()}
function drawClock(){const d=running||s.current,n=Math.floor(s.seconds[d]||0);const label=(running?'Ⅱ ':'▷ ')+'J'+d+' · '+String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');let button=by('clock').querySelector('button');if(!button){button=document.createElement('button');by('clock').append(button)}button.textContent=label;button.dataset.act='timer/'+d}
function timer(d){tick();running=running===d?0:d;s.current=d;save();drawClock();if(route().startsWith('jour/'))render()}
let audioState='Initialisation du mode hors ligne…',utterance=null;
function speak(str){if(!('speechSynthesis' in window)){notify('Synthèse vocale indisponible sur ce navigateur. La transcription est accessible.');return}speechSynthesis.cancel();utterance=new SpeechSynthesisUtterance(str);const voices=speechSynthesis.getVoices(),voice=voices.find(v=>/^es[-_](MX|CO|PE|AR|CL|US|419)/i.test(v.lang))||voices.find(v=>/^es/i.test(v.lang));if(voice)utterance.voice=voice;utterance.lang=voice?.lang||'es-MX';utterance.rate=.9;utterance.onerror=e=>{if(!['interrupted','canceled'].includes(e.error))notify('Lecture indisponible. Vérifie la présence d’une voix espagnole sur cet appareil.')};speechSynthesis.speak(utterance)}
let recorder=null,stream=null,recordURL='',micRequest=0;
function clearAudio(){micRequest++;if(recorder&&recorder.state==='recording'){recorder.onstop=null;recorder.stop()}stream?.getTracks().forEach(t=>t.stop());stream=null;recorder=null;if(recordURL){URL.revokeObjectURL(recordURL);recordURL=''}if('speechSynthesis'in window)speechSynthesis.cancel()}
async function recordVoice(){
 if(recorder?.state==='recording'){recorder.stop();return}
 if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder){notify('Enregistrement indisponible ici. Utilise le dictaphone de ton appareil.');return}
 const request=++micRequest;
 try{const source=await navigator.mediaDevices.getUserMedia({audio:true});if(request!==micRequest){source.getTracks().forEach(t=>t.stop());return}stream=source;
 const mime=['audio/mp4','audio/webm;codecs=opus','audio/webm'].find(t=>MediaRecorder.isTypeSupported(t));
 recorder=new MediaRecorder(source,mime?{mimeType:mime}:undefined);const parts=[],r=recorder;r.ondataavailable=e=>{if(e.data.size)parts.push(e.data)};r.onstop=()=>{source.getTracks().forEach(t=>t.stop());if(request!==micRequest)return;if(recordURL)URL.revokeObjectURL(recordURL);recordURL=URL.createObjectURL(new Blob(parts,{type:r.mimeType}));by('playback').innerHTML='<audio controls src="'+recordURL+'"></audio> <a download="destino-oral.'+(r.mimeType.includes('mp4')?'m4a':'webm')+'" href="'+recordURL+'">Télécharger la piste</a>';by('recstatus').textContent='Prise terminée.';document.querySelector('[data-act="record"]').textContent='Nouvelle prise';recorder=null};r.start();by('recstatus').textContent='Micro actif';document.querySelector('[data-act="record"]').textContent='Arrêter l’enregistrement';
 }catch{sourceStop();notify('Microphone inaccessible. Vérifie l’autorisation du navigateur ou utilise ton dictaphone.')}
}
function sourceStop(){stream?.getTracks().forEach(t=>t.stop());stream=null;recorder=null}
function download(){const url=URL.createObjectURL(new Blob([JSON.stringify(s)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='destino-progression.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)}
async function importFile(file){if(!file)return;try{if(file.size>15e6)throw Error();let x=JSON.parse(await file.text());if(x.version!==3)x=convert(x);if(!validate(x))throw Error();if(!confirm('Remplacer la progression de cet appareil par la copie importée ?'))return;running=0;s=x;save();render();notify('Progression importée.')}catch{notify('Copie invalide. Ta progression actuelle est conservée.')}finally{if(by('import'))by('import').value=''}}
const firstSteps=[
 ['Les cinq voyelles','Les voyelles espagnoles sont généralement plus stables qu’en français. Prononce chaque voyelle de casa, mesa, Lima, poco et luna. Le u de luna se rapproche du « ou » français.',[['casa','maison'],['mesa','table'],['Lima','Lima'],['poco','peu'],['luna','lune']]],
 ['Épeler son nom','Pour épeler, donne le nom des lettres. Le h est muet dans hola. Ñ représente un son proche du gn de montagne. Dans une grande partie de l’Amérique hispanophone, c devant e ou i et z ont le même son que s. Écoute puis épelle un prénom.',[['a, be, ce, de, e, efe, ge','a · b · c · d · e · f · g'],['hache, i, jota, ka, ele, eme, ene, eñe','h · i · j · k · l · m · n · ñ'],['o, pe, cu, erre, ese, te, u','o · p · q · r · s · t · u'],['uve, uve doble, equis, ye, zeta','v · w · x · y · z'],['¿Cómo se escribe?','Comment ça s’écrit ?']]],
 ['Savoir où appuyer la voix','Un mot terminé par une voyelle, n ou s porte généralement l’accent tonique sur l’avant-dernière syllabe. Après une autre consonne, il tombe généralement sur la dernière. Un accent écrit peut déplacer cet appui. Compare hablo et habló.',[['hablo','je parle · HA-blo'],['habló','il ou elle a parlé · ha-BLÓ'],['examen','examen · e-XA-men'],['exámenes','examens · e-XÁ-me-nes'],['laboratorio','laboratoire · la-bo-ra-TO-rio']]],
 ['Compter de zéro à cent','Répète les séries à voix haute. Entre 16 et 29, le nombre s’écrit en un mot. À partir de 31, intercale y entre la dizaine et l’unité. Cien signifie cent exactement, ciento uno signifie cent un.',[['cero, uno, dos, tres, cuatro, cinco','0 à 5'],['seis, siete, ocho, nueve, diez','6 à 10'],['once, doce, trece, catorce, quince','11 à 15'],['dieciséis, diecisiete, dieciocho, diecinueve, veinte','16 à 20'],['veintiuno, veintidós, veintitrés, veinticuatro, veinticinco','21 à 25'],['veintiséis, veintisiete, veintiocho, veintinueve','26 à 29'],['treinta, cuarenta, cincuenta, sesenta','30, 40, 50, 60'],['setenta, ochenta, noventa, cien','70, 80, 90, 100'],['treinta y dos','32'],['ciento cinco','105'],['doscientos, quinientos, mil','200, 500, 1 000']]],
 ['Dates, horaires et prix','Pour la date, place le jour avant le mois. Pour le premier du mois, primero de est courant en Amérique latine. Pour le prix, le verbe cuesta s’accorde avec l’objet vendu. Deux billets donnent cuestan.',[['enero, febrero, marzo, abril','janvier à avril'],['mayo, junio, julio, agosto','mai à août'],['septiembre, octubre, noviembre, diciembre','septembre à décembre'],['el primero de marzo','le premier mars'],['el doce de agosto','le douze août'],['a las ocho y media','à huit heures et demie'],['cuesta quince soles','ça coûte quinze soles'],['cuestan treinta pesos','ils ou elles coûtent trente pesos']]],
 ['Poser sa première question','L’espagnol encadre la question par deux signes. Qué interroge sur une chose, dónde sur un lieu, cuándo sur un moment et cuánto sur une quantité. Dans une question directe, ces mots portent un accent écrit.',[['¿Qué estudias?','Qu’est-ce que tu étudies ?'],['¿Dónde vives?','Où habites-tu ?'],['¿Cuándo empieza la clase?','Quand commence le cours ?'],['¿Cuánto cuesta?','Combien ça coûte ?'],['¿Podrías repetir, por favor?','Pourrais-tu répéter, s’il te plaît ?']]]
];
function starter(){return title('Avant le jour 1','Premiers pas en espagnol')+'<p>Commence par écouter, puis répète à voix haute. Tu peux revenir à ces six repères pendant toute l’année.</p><div class="stack">'+firstSteps.map(([t,h,rows],i)=>'<details class="panel" '+(i===0?'open':'')+'><summary>'+esc(t)+'</summary><p>'+esc(h)+'</p>'+rows.map(([es,fr],j)=>'<div class="word"><div><b lang="es">'+esc(es)+'</b>'+esc(fr)+'</div>'+btn('Écouter','starter/'+i+'/'+j,'light')+'</div>').join('')+'</details>').join('')+'</div><p class="section">'+link('Ouvrir la première séance','jour/1','btn')+'</p>'}

const primary=[['accueil','Aujourd’hui'],['parcours','Parcours'],['lexique','Lexique'],['verbes','Conjugaison'],['revision','Révisions'],['examens','Examens'],['progression','Progression']];
function render(){
 clearAudio();const [r,a,b]=route().split('/'),d=Number(a),w=d-1;let html,tab=r;
 if(r==='debut'){html=starter();tab='parcours'}else if(r==='parcours')html=plan();
 else if(r==='semaine'&&Number.isInteger(w)&&w>=0&&w<52){html=week(w);tab='parcours'}
 else if(r==='cours'&&Number.isInteger(w)&&w>=0&&w<52){html=title('Semaine '+d,weeks[w].title)+grammar(w)+link('Revenir à la semaine','semaine/'+d);tab='parcours'}
 else if(r==='jour'&&Number.isInteger(d)&&d>=1&&d<=365){html=day(d);tab='parcours'}
 else if(r==='atelier'&&Number.isInteger(d)&&d>=1&&d<=365&&/^[0-4]$/.test(b)){html=workshop(d,+b);tab='parcours'}
 else if(r==='lexique'){page=0;html=lexicon(w)}
 else if(r==='verbes')html=verbPanel();
 else if(r==='revision')html=review();
 else if(r==='examens')html=examHub();
 else if(r==='evaluation'&&keyOK(a)){html=evaluation(a);tab=a==='revision'?'revision':a.startsWith('v-')?'verbes':'examens'}
 else if(r==='progression')html=historyPage();
 else{html=home();tab='accueil'}
 by('nav').innerHTML=primary.map(([l,n])=>'<a href="#'+l+'" '+(l===tab?'aria-current="page" class="current"':'')+'>'+n+'</a>').join('');
 by('view').innerHTML=html;if(by('wordlist'))listWords();if(by('forms'))showForms();if(by('offlineState'))by('offlineState').textContent=audioState;
 drawClock();if(!storageOK)notify('Stockage local indisponible. Exporte ta progression.');
}
document.addEventListener('click',e=>{
 if(e.target.closest('.skip')){e.preventDefault();by('view').focus();return}const button=e.target.closest('[data-act]');if(!button)return;const [action,a,b]=button.dataset.act.split('/'),n=+a;
 if(action==='timer')timer(n);
 if(action==='selectday'){s.current=n;save();notify('Séance choisie pour ton carnet.');drawClock()}
 if(action==='follow')speak(DL.transfer[n][4]);if(action==='starter')speak(firstSteps[n][2][+b][0]);if(action==='speakword')speak(words[n][0]);if(action==='model')speak(weeks[n].model);if(action==='audio')speak(a==='final'?finalScene[0]:a.startsWith('cas-')?DL.dossiers[+a.slice(4)][1]:weeks[n].scene[0]);
 if(action==='page'){page+=n;listWords()}
 if(action==='record')recordVoice();
 if(action==='export')download();
 if(action==='step'){const steps=s.steps[n]||[];s.steps[n]=[...new Set([...steps,+b])];s.current=n;save();location.hash='jour/'+n}
 if(action==='finish'&&s.steps[n]?.length===5){s.done[n]=new Date().toISOString().slice(0,10);s.current=Math.min(365,n+1);if(running===n)running=0;save();location.hash='accueil'}
 if(action==='quiz')startQuiz(a);
 if(action==='qsound')speak(currentQuiz()[2].sound);
 if(action==='choice')answer(currentQuiz()[2].opts[n]);if(action==='skip')answer('',true);if(action==='next')next(a);
 if(action==='variant'){const [,z,q]=currentQuiz();if(z?.feedback&&q.practice){z.responses.at(-1).ok=true;save();render()}}
 if(action==='tile'){const input=by('answer');input.value+=(input.value?' ':'')+currentQuiz()[2].tiles[n];button.disabled=true}
 if(action==='untile'){by('answer').value='';document.querySelectorAll('[data-act^="tile/"]').forEach(el=>el.disabled=false)}
});
document.addEventListener('submit',e=>{if(e.target.id==='answerForm'){e.preventDefault();answer(by('answer').value)}});
document.addEventListener('change',e=>{const el=e.target;if(el.id==='stage')by('weeklist').innerHTML=weekTiles(el.value);if(['wordweek','kind'].includes(el.id)){page=0;listWords()}if(['verb','tense'].includes(el.id))showForms();if(el.id==='import')importFile(el.files[0]);if(el.dataset.criterion!=null){const k=el.dataset.key;const values=new Set(s.checks[k]||[]);if(el.checked)values.add(+el.dataset.criterion);else values.delete(+el.dataset.criterion);s.checks[k]=[...values];save()}});
document.addEventListener('input',e=>{if(e.target.id==='findword'){page=0;listWords()}if(e.target.id==='draft'){s.drafts[e.target.dataset.key]=e.target.value;by('draftcount').textContent=countWords(e.target.value)+' mots · brouillon sauvegardé sur cet appareil';save()}});
window.addEventListener('storage',e=>{if(e.key!=='destino-v3'||!e.newValue)return;try{const newer=JSON.parse(e.newValue);if(validate(newer)){s=newer;if(document.activeElement?.id!=='draft')render()}}catch{}});
window.addEventListener('hashchange',()=>{render();window.scrollTo(0,0);by('view').focus({preventScroll:true})});
document.addEventListener('visibilitychange',()=>{lastTick=Date.now();if(document.hidden)save()});window.addEventListener('pagehide',()=>{save();clearAudio()});
if('speechSynthesis'in window)speechSynthesis.getVoices();
if('serviceWorker'in navigator&&['https:','http:'].includes(location.protocol)){navigator.serviceWorker.register('./sw.js').then(()=>navigator.serviceWorker.ready).then(()=>{audioState='Cours téléchargés pour une utilisation hors ligne sur cet appareil.';if(by('offlineState'))by('offlineState').textContent=audioState}).catch(()=>{audioState='Mise en cache indisponible. Garde une connexion pour ouvrir le site.';if(by('offlineState'))by('offlineState').textContent=audioState})}else audioState='Pour installer et conserver le site hors ligne, ouvre sa version HTTPS ou localhost.';
setInterval(tick,1000);render();
