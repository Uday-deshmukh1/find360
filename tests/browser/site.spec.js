import { test,expect } from '@playwright/test';
const property={id:'11111111-1111-1111-1111-111111111111',title:'Regression Test Home',price:25000,location:'Amaravati',property_type:'Rent',bhk:'2 BHK',description:'Test property',image_urls:['/pic/rent/a1.jpeg'],amenities:[],owner_id:'test-user',owner_name:'Test Owner',owner_email:'test@example.invalid',owner_mobile:'9876543210',status:'approved',verified:true,created_at:'2026-11-26T12:00:00Z'};
async function setup(page,{signedIn=false,role='user'}={}) {
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 // Tests isolate application logic from third-party CDN/iframe availability.
 await page.route('**/*',route=>{
  const url=new URL(route.request().url());
  if(url.hostname==='127.0.0.1')return route.continue();
  if(url.hostname==='cdn.tailwindcss.com')return route.fulfill({contentType:'text/javascript',body:'window.tailwind={};'});
  return route.fulfill({body:'',contentType:route.request().resourceType()==='script'?'text/javascript':'text/plain'});
 });
 await page.route('**/assets/js/supabase-config.js*',route=>route.fulfill({contentType:'text/javascript',body:`
 window.__calls=[];
 const fixture=${JSON.stringify(property)};
 const profile={id:'test-user',role:${JSON.stringify(role)},banned:false,name:'Test User',email:'test@example.invalid'};
 const session=${signedIn} ? {user:{id:'test-user',email:'test@example.invalid',user_metadata:{full_name:'Test User'}}}:null;
 var supabase={
 auth:{
 getSession:async()=>({data:{session}}),
 signOut:async()=>({error:null}),
 signInWithPassword:async args=>{window.__calls.push(['password',args]);return {error:{message:'Invalid login credentials'}};},
 signUp:async args=>{window.__calls.push(['signup',args]);return {data:{session:null},error:null};},
 signInWithOAuth:async args=>{window.__calls.push(['oauth',args]);return {data:{},error:{message:'Test OAuth response'}};}
 },
 from(table){
 let single=false;
 const chain={};
 for(const method of ['select','eq','neq','order','limit','in','or','insert','update','delete','match']){
 chain[method]=(...args)=>{window.__calls.push([table,method,...args]);return chain;};
 }
 chain.single=chain.maybeSingle=()=>{single=true;return chain;};
 chain.then=(resolve,reject)=>Promise.resolve({data:table==='users'?(single?profile:[profile]):table==='properties'?(single?fixture:[fixture]):[],count:1,error:null}).then(resolve,reject);
 return chain;
 }
 };
 `}));
 return errors;
}
test('home navigation and mobile viewport load',async({page})=>{
 const errors=await setup(page);
 await page.setViewportSize({width:390,height:844});
 await page.goto('/');
 await expect(page.locator('a[href="login.html"]').first()).toBeVisible();
 await page.locator('a[href="login.html"]').first().click();
 await expect(page).toHaveURL(/login.html/);
 expect(errors).toEqual([]);
});
test('login, signup and Google error states remain usable',async({page})=>{
 const errors=await setup(page);await page.goto('/login.html');
 await page.locator('#email').fill('test@example.invalid');await page.locator('#password').fill('test-password');
 await page.locator('#auth-btn').click();await expect(page.locator('#auth-status')).toContainText('Invalid login');
 await expect(page.locator('#auth-btn')).toBeEnabled();
 await page.locator('#tab-signup').click();await page.locator('#auth-btn').click();
 await expect(page.locator('#auth-status')).toContainText('Confirmation email sent');
 await page.locator('#google-btn').click();await expect(page.locator('#auth-status')).toContainText('Test OAuth');
 const call=await page.evaluate(()=>window.__calls.find(c=>c[0]==='oauth'));
 expect(call[1].provider).toBe('google');expect(call[1].options.redirectTo).toBe('http://127.0.0.1:3100/callback.html');
 expect(errors).toEqual([]);
});
for(const route of ['app.html','admin.html']){
 test('unauthenticated '+route+' redirects home',async({page})=>{
 const errors=await setup(page);await page.goto('/'+route);await expect(page).toHaveURL(/index.html/);expect(errors).toEqual([]);
 });
}
test('callback without a session reports sign-in required',async({page})=>{
 const errors=await setup(page);await page.goto('/callback.html');await expect(page.locator('#error')).toContainText('No active session');expect(errors).toEqual([]);
});
test('listing search, favorites and account Google connection',async({page})=>{
 const errors=await setup(page,{signedIn:true});await page.goto('/app.html');
 await expect(page.locator('#properties-list')).toContainText(property.title);
 await page.locator('#property-search').fill('No matching listing');await expect(page.locator('#empty-state')).toBeVisible();
 await page.locator('#property-search').fill('Regression');await expect(page.locator('#properties-list')).toContainText(property.title);
 await page.locator('#properties-list button[onclick^="toggleLike"]').first().click();
 expect(await page.evaluate(()=>window.__calls.some(c=>c[0]==='likes'&&c[1]==='insert'))).toBe(true);
 await page.evaluate(()=>connectGoogle());
 expect(await page.evaluate(()=>window.__calls.find(c=>c[0]==='oauth')[1].provider)).toBe('google');
 expect(errors).toEqual([]);
});
for(const role of ['user','admin']){
 test(role+' dashboard renders the correct controls',async({page})=>{
 const errors=await setup(page,{signedIn:true,role});await page.goto('/admin.html');
 await expect(page.locator('#dash-title')).toHaveText(role==='admin'?'Admin Dashboard':'My Dashboard');
 if(role==='user')await expect(page.locator('[data-sec="users"]')).toBeHidden();
 expect(errors).toEqual([]);
 });
}
for(const route of ['property.html','detail.html']){
 test(route+' handles absent IDs and renders a listing',async({page})=>{
 const errors=await setup(page);await page.goto('/'+route);
 await expect(page.locator('body')).toContainText('Property not found');
 await page.goto('/'+route+'?id='+property.id);await expect(page).toHaveTitle('Find 360 - '+property.title);
 await expect(page.locator('img[src="/pic/rent/a1.jpeg"]').first()).toBeAttached();
 expect(errors).toEqual([]);
 });
}
