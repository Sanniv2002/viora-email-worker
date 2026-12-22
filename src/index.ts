import type { Env, EmailPayload } from "./types";
import { isAuthorized, isSafeAppUrl, isValidEmail } from "./security";
import { passwordResetEmail, signInAlertEmail, verificationEmail, welcomeEmail, passwordChangedEmail, emailChangedEmail, maintenanceEmail, serviceRestoredEmail, deploymentSuccessEmail, deploymentFailureEmail, billingThresholdEmail } from "./templates";
const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), {status,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store"}});
async function readPayload(request:Request):Promise<EmailPayload|null>{ const len=Number(request.headers.get("content-length")||0); if(len>16384)return null; try{const b=await request.json() as Record<string,unknown>;if(!b||typeof b!=="object"||Array.isArray(b))return null;return b as unknown as EmailPayload;}catch{return null;} }
async function deliver(env:Env,to:string,subject:string,html:string,text:string):Promise<void>{
 if(!env.BREVO_API_KEY)throw new Error("BREVO_API_KEY is not configured"); if(!env.MAIL_FROM)throw new Error("MAIL_FROM is not configured");
 const r=await fetch("https://api.brevo.com/v3/smtp/email",{method:"POST",headers:{accept:"application/json","api-key":env.BREVO_API_KEY,"content-type":"application/json"},body:JSON.stringify({sender:{name:env.BRAND_NAME||"Viora",email:env.MAIL_FROM},to:[{email:to}],...(env.SUPPORT_EMAIL?{replyTo:{email:env.SUPPORT_EMAIL,name:`${env.BRAND_NAME||"Viora"} Support`}}:{}),subject,htmlContent:html,textContent:text})});
 if(!r.ok)throw new Error(`Brevo API returned HTTP ${r.status}`); await r.text();
}
export default { async fetch(request:Request,env:Env):Promise<Response>{
 const url=new URL(request.url), path=url.pathname;
 if(request.method==="GET"&&path==="/health")return json({service:"viora-email-service",status:"ok"});
 if(request.method!=="POST")return json({error:"method_not_allowed"},405);
 if(!path.startsWith("/v1/email/"))return json({error:"not_found"},404);
 if(!(await isAuthorized(request,env)))return json({error:"unauthorized"},401);
 const p=await readPayload(request); if(!p)return json({error:"invalid_json_or_payload_too_large"},400); if(!isValidEmail(p.to))return json({error:"invalid_recipient"},400);
 const name=typeof p.name==="string"?p.name.slice(0,120):"there", brand={name:env.BRAND_NAME||"Viora",logoUrl:env.EMAIL_LOGO_URL?.trim()||new URL("/viora-icon.png",url.origin).toString()}; let mail;
 if(path==="/v1/email/verification") {if(!isSafeAppUrl(p.verificationUrl,env))return json({error:"invalid_verification_url"},400);mail=verificationEmail(name,p.verificationUrl!,brand);}
 else if(path==="/v1/email/welcome"){const u=p.loginUrl||env.APP_BASE_URL;if(!isSafeAppUrl(u,env))return json({error:"invalid_login_url"},400);mail=welcomeEmail(name,u,brand);}
 else if(path==="/v1/email/password-reset"){if(!isSafeAppUrl(p.resetUrl,env))return json({error:"invalid_reset_url"},400);mail=passwordResetEmail(name,p.resetUrl!,brand);}
 else if(path==="/v1/email/sign-in-alert"){const u=p.loginUrl||env.APP_BASE_URL;if(!isSafeAppUrl(u,env))return json({error:"invalid_login_url"},400);mail=signInAlertEmail(name,typeof p.details==="string"?p.details.slice(0,500):"",u,brand);}
 else if(path==="/v1/email/password-changed")mail=passwordChangedEmail(name,brand);
 else if(path==="/v1/email/email-changed"){if(!isValidEmail(p.oldEmail)||!isValidEmail(p.newEmail))return json({error:"invalid_email_change_details"},400);mail=emailChangedEmail(name,p.oldEmail,p.newEmail,brand);}
 else if(path==="/v1/email/maintenance"){if(typeof p.message!=="string"||!p.message.trim())return json({error:"message_required"},400);mail=maintenanceEmail(p.title||"Scheduled maintenance",p.message.slice(0,3000),p.scheduledAt||"",brand);}
 else if(path==="/v1/email/service-restored"){mail=serviceRestoredEmail(p.title||"Service restored",typeof p.message==="string"?p.message.slice(0,3000):"",brand);}
 else if(path==="/v1/email/deployment-success"){
   if(typeof p.projectName!=="string"||!p.projectName.trim()||typeof p.environment!=="string"||!p.environment.trim())return json({error:"project_and_environment_required"},400);
   if(p.deploymentUrl!==undefined&&!isSafeAppUrl(p.deploymentUrl,env))return json({error:"invalid_deployment_url"},400);
   mail=deploymentSuccessEmail(p.projectName.slice(0,160),p.environment.slice(0,80),typeof p.version==="string"?p.version.slice(0,160):"",p.deploymentUrl,brand);
 }
 else if(path==="/v1/email/deployment-failure"){
   if(typeof p.projectName!=="string"||!p.projectName.trim()||typeof p.environment!=="string"||!p.environment.trim()||typeof p.errorMessage!=="string"||!p.errorMessage.trim())return json({error:"project_environment_and_error_required"},400);
   if(p.deploymentUrl!==undefined&&!isSafeAppUrl(p.deploymentUrl,env))return json({error:"invalid_deployment_url"},400);
   mail=deploymentFailureEmail(p.projectName.slice(0,160),p.environment.slice(0,80),typeof p.version==="string"?p.version.slice(0,160):"",p.errorMessage.slice(0,5000),p.deploymentUrl,brand);
 }
 else if(path==="/v1/email/billing-threshold"){
   if(typeof p.thresholdPercent!=="number"||!Number.isFinite(p.thresholdPercent)||p.thresholdPercent<1||p.thresholdPercent>1000||typeof p.currentSpend!=="string"||!p.currentSpend.trim()||typeof p.budgetLimit!=="string"||!p.budgetLimit.trim())return json({error:"billing_threshold_details_required"},400);
   if(p.billingUrl!==undefined&&!isSafeAppUrl(p.billingUrl,env))return json({error:"invalid_billing_url"},400);
   mail=billingThresholdEmail(p.thresholdPercent,p.currentSpend.slice(0,80),p.budgetLimit.slice(0,80),typeof p.billingPeriod==="string"?p.billingPeriod.slice(0,120):undefined,p.billingUrl,brand);
 }
 else return json({error:"unknown_email_type"},404);
 const requestId=crypto.randomUUID(); try{await deliver(env,p.to,mail.subject,mail.html,mail.text);console.log(JSON.stringify({event:"email_accepted",requestId,type:path.split("/").pop(),provider:"brevo"}));return json({accepted:true,requestId});}
 catch(e){console.error(JSON.stringify({event:"email_delivery_failed",requestId,provider:"brevo",error:e instanceof Error?e.message:"unknown"}));return json({error:"email_delivery_failed",requestId},502);}
 }};
