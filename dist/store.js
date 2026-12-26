import {validateListing,canReserve} from './domain.js';
let fb=null,user=null,listeners=[];const KEY='foodbridge-demo-v1';
const config=window.FOODBRIDGE_CONFIG;
export const live=!!config?.projectId;
function demoData(){let data=JSON.parse(localStorage.getItem(KEY)||'null');if(!data){const now=Date.now();data={listings:[{id:'sample-meal',ownerId:'sample-donor',donorName:'Neighbourhood Kitchen',title:'Fresh vegetable rice & dal',category:'meal',diet:'Vegetarian',area:'Kurla West',total:12,available:12,preparedAt:now-1800000,deadline:now+14400000,allergens:'Contains dairy. Prepared in a kitchen handling wheat and nuts.',storage:'Kept hot in an insulated container.',description:'Freshly prepared extra lunch portions. Please bring a clean container.',status:'open',createdAt:now},{id:'sample-bakery',ownerId:'sample-baker',donorName:'The Corner Bakery',title:'A little basket of fresh bread',category:'bakery',diet:'Vegetarian',area:'Chembur',total:8,available:8,preparedAt:now-3600000,deadline:now+18000000,allergens:'Contains wheat, dairy and sesame.',storage:'Covered and stored at room temperature.',description:'Unsold bread from today’s batch. One portion is a small bread pack.',status:'open',createdAt:now},{id:'sample-produce',ownerId:'sample-grocer',donorName:'Community Produce Stand',title:'Seasonal fruit sharing packs',category:'produce',diet:'Vegan',area:'Bandra East',total:6,available:6,preparedAt:now-3600000,deadline:now+21600000,allergens:'No known allergens. Cross-contact cannot be ruled out.',storage:'Whole fruit kept in a cool shaded place.',description:'Ripe bananas and oranges. Please wash before eating.',status:'open',createdAt:now}],reservations:[],private:{'sample-meal':{address:'Demo only — no real pickup location'},'sample-bakery':{address:'Demo only — no real pickup location'},'sample-produce':{address:'Demo only — no real pickup location'}},reports:[]};localStorage.setItem(KEY,JSON.stringify(data));}return data;}
function save(d){localStorage.setItem(KEY,JSON.stringify(d));listeners.forEach(fn=>fn());}
export async function init(onChange){listeners.push(onChange);if(live){const [app,auth,db]=await Promise.all([import('https://www.gstatic.com/firebasejs/12.6.0/firebase-app.js'),import('https://www.gstatic.com/firebasejs/12.6.0/firebase-auth.js'),import('https://www.gstatic.com/firebasejs/12.6.0/firebase-firestore.js')]);fb={...auth,...db,auth:auth.getAuth(app.initializeApp(config)),db:db.getFirestore()};auth.onAuthStateChanged(fb.auth,u=>{user=u;onChange();});db.onSnapshot(db.collection(fb.db,'listings'),()=>onChange(),e=>onChange(e));}else {user=JSON.parse(sessionStorage.getItem('fb-demo-user')||'null');demoData();window.addEventListener('storage',onChange);}return onChange();}
export function currentUser(){return user;}
export async function signIn(email,password,signup,name){if(live){const result=signup?await fb.createUserWithEmailAndPassword(fb.auth,email,password):await fb.signInWithEmailAndPassword(fb.auth,email,password);if(signup)await fb.updateProfile(result.user,{displayName:name});user=result.user;}else {user={uid:'demo-'+email.toLowerCase().replace(/[^a-z0-9]/g,'-'),email,displayName:name||email.split('@')[0]};sessionStorage.setItem('fb-demo-user',JSON.stringify(user));}listeners.forEach(fn=>fn());}
export async function signOut(){if(live)await fb.signOut(fb.auth);user=null;sessionStorage.removeItem('fb-demo-user');listeners.forEach(fn=>fn());}
export async function resetPassword(email){if(!live)throw Error('Password reset is available when Firebase is connected.');await fb.sendPasswordResetEmail(fb.auth,email);}
function requireUser(){if(!user)throw Error('Please sign in first.');return user;}
export async function listings(){if(!live)return demoData().listings;return (await fb.getDocs(fb.collection(fb.db,'listings'))).docs.map(d=>({id:d.id,...d.data()}));}
export async function createListing(values){requireUser();validateListing(values);const {address,...rest}=values;const v={...rest,ownerId:user.uid,available:values.total,status:'open',createdAt:Date.now()};if(live){const ref=fb.doc(fb.collection(fb.db,'listings'));const batch=fb.writeBatch(fb.db);batch.set(ref,v);batch.set(fb.doc(fb.db,'pickup',ref.id),{ownerId:user.uid,address});await batch.commit();}else{let d=demoData();v.id=crypto.randomUUID();d.listings.unshift(v);d.private[v.id]={ownerId:user.uid,address};save(d);}}
export async function reservations(){if(!user)return [];if(!live)return demoData().reservations.filter(r=>r.recipientId===user.uid||r.ownerId===user.uid);const results=await Promise.all(['recipientId','ownerId'].map(field=>fb.getDocs(fb.query(fb.collection(fb.db,'reservations'),fb.where(field,'==',user.uid)))));return [...new Map(results.flatMap(s=>s.docs.map(d=>[d.id,{id:d.id,...d.data()}]))).values()];}
export async function reserve(l,qty){
  requireUser();
  canReserve(l,qty,user);
  const id=l.id+'_'+user.uid;
  const r={listingId:l.id,recipientId:user.uid,recipientName:user.displayName||'Neighbour',ownerId:l.ownerId,quantity:qty,status:'reserved',createdAt:Date.now(),code:String(crypto.getRandomValues(new Uint32Array(1))[0]%900000+100000)};
  if(live){
    await fb.runTransaction(fb.db,async tx=>{
      const lr=fb.doc(fb.db,'listings',l.id),rr=fb.doc(fb.db,'reservations',id);
      // Missing document ko direct get karne par rules permission-denied dete hain,
      // isliye pehle apni reservations query karke check karte hain.
      const mine=await fb.getDocs(fb.query(fb.collection(fb.db,'reservations'),fb.where('recipientId','==',user.uid)));
      const exists=mine.docs.some(d=>d.id===id);
      const ls=await tx.get(lr);
      const rs=exists?await tx.get(rr):null;
      if(!ls.exists())throw Error('Listing no longer exists.');
      if(rs?.exists()&&rs.data().status!=='cancelled')throw Error('You already have a reservation for this food.');
      canReserve(ls.data(),qty,user);
      tx.update(lr,{available:ls.data().available-qty});
      tx.set(rr,r);
    });
  }else{
    const d=demoData(),fresh=d.listings.find(x=>x.id===l.id),old=d.reservations.find(x=>x.id===id);
    if(old&&old.status!=='cancelled')throw Error('You already reserved this food.');
    canReserve(fresh,qty,user);
    fresh.available-=qty;
    d.reservations=d.reservations.filter(x=>x.id!==id);
    d.reservations.push({id,...r});
    save(d);
  }
}
export async function changeReservation(r,action){requireUser();if(!['cancelled','collected'].includes(action))throw Error('Invalid action.');if(live){await fb.runTransaction(fb.db,async tx=>{const rr=fb.doc(fb.db,'reservations',r.id),lr=fb.doc(fb.db,'listings',r.listingId);const [rs,ls]=await Promise.all([tx.get(rr),tx.get(lr)]);if(!rs.exists()||rs.data().status!=='reserved')throw Error('This reservation has already changed.');const x=rs.data();if(action==='cancelled'&&x.recipientId!==user.uid)throw Error('Only the recipient can cancel.');if(action==='collected'&&x.ownerId!==user.uid)throw Error('Only the donor can confirm collection.');tx.update(rr,{status:action});if(action==='cancelled')tx.update(lr,{available:ls.data().available+x.quantity});});}else{const d=demoData(),x=d.reservations.find(x=>x.id===r.id);if(!x||x.status!=='reserved')throw Error('Reservation already changed.');if((action==='cancelled'?x.recipientId:x.ownerId)!==user.uid)throw Error('Not allowed.');x.status=action;if(action==='cancelled')d.listings.find(l=>l.id===x.listingId).available+=x.quantity;save(d);}}
export async function pickup(id){requireUser();if(live){const s=await fb.getDoc(fb.doc(fb.db,'pickup',id));if(!s.exists())throw Error('Pickup details unavailable.');return s.data();}return demoData().private[id];}
export async function closeListing(l){requireUser();if(l.ownerId!==user.uid)throw Error('Not allowed.');if(live)await fb.updateDoc(fb.doc(fb.db,'listings',l.id),{status:'closed'});else {const d=demoData();d.listings.find(x=>x.id===l.id).status='closed';save(d);}}
export async function report(listingId,reason){requireUser();if(!reason.trim())throw Error('Describe the concern.');const r={listingId,reason:reason.slice(0,1000),reporterId:user.uid,createdAt:Date.now(),status:'new'};if(live)await fb.addDoc(fb.collection(fb.db,'reports'),r);else{const d=demoData();d.reports.push(r);save(d);}}