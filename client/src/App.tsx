import { useEffect } from "react";
import { Route, Switch, useLocation } from "wouter";
import { industries, products, solutions } from "./data/siteData";
import { ContactPage, ContentPage, HomePage, NotFoundPage, PortfolioIndex, PortfolioPageView, ProductPage, ProductsPage } from "./pages/SitePages";
import { CommandCenterPage, IdentityReadinessPage, WorkspaceGatePage } from "./pages/AdminPages";
import { AuthProvider } from "@/contexts/AuthContext";
import { LoginPage } from "@/pages/LoginPage";
import { DashboardPage } from "@/pages/DashboardPage";
import { ProductLauncherPage } from "@/pages/ProductLauncherPage";

type Meta = { title: string; description: string };
const fixedMeta: Record<string, Meta> = {
  "/": {title:"Quadritech Solutions | Engineering the Future",description:"Quadritech builds intelligent enterprise software, digital platforms and technology infrastructure. Explore the proposed connected technology ecosystem."},
  "/products": {title:"Products | Quadritech Solutions",description:"Explore twelve proposed Quadritech product domains spanning identity, collaboration, operations, security, AI, cloud and data."},
  "/solutions": {title:"Solutions | Quadritech Solutions",description:"Explore proposed approaches to enterprise transformation challenges, from AI and identity to automation and digital resilience."},
  "/industries": {title:"Industries | Quadritech Solutions",description:"Explore technology perspectives for banking, telecommunications, government, healthcare, education and other industries."},
  "/company": {title:"Company | Quadritech Solutions",description:"Quadritech is an African-founded technology company building a proposed portfolio of enterprise software, intelligent systems and digital infrastructure."},
  "/company/mission": {title:"Mission & Vision | Quadritech Solutions",description:"Proposed mission and vision statements for Quadritech Solutions, subject to company approval."},
  "/company/leadership": {title:"Leadership | Quadritech Solutions",description:"Verified Quadritech leadership profiles have not been supplied for this preview."},
  "/company/careers": {title:"Careers | Quadritech Solutions",description:"No verified open positions were supplied for this preview."},
  "/company/newsroom": {title:"Newsroom | Quadritech Solutions",description:"No company announcements or press coverage have been supplied for this preview."},
  "/technology": {title:"Technology & Innovation | Quadritech Solutions",description:"Explore Quadritech’s proposed engineering and technology focus areas."},
  "/developers": {title:"Developers | Quadritech Solutions",description:"Developer entry point for future Quadritech API and integration resources. No implemented public API is claimed."},
  "/resources": {title:"Resources | Quadritech Solutions",description:"A content area for verified Quadritech insights and technical resources."},
  "/contact": {title:"Contact | Quadritech Solutions",description:"Contact setup is pending verified routing details; this review build does not transmit or store enquiries."},
  "/admin": {title:"Command Center | Quadritech Solutions",description:"Protected service gateway. Quadritech Identity is not configured; administrative access remains closed."},
  "/admin/identity": {title:"Quadritech Identity | Service Readiness",description:"Read-only status page. Quadritech Identity is not deployed; no account or sign-in actions are available."},
  "/admin/workspace": {title:"Enterprise Workspace | Quadritech Solutions",description:"Enterprise Workspace access remains closed until Quadritech Identity is configured. No customer data or administrative actions are exposed."},
  "/privacy": {title:"Privacy notice draft | Quadritech Solutions",description:"Privacy notice content requires company and legal review before production use."},
  "/cookies": {title:"Cookie notice draft | Quadritech Solutions",description:"Cookie disclosure requires company review before production use."},
  "/terms": {title:"Terms of use draft | Quadritech Solutions",description:"Terms of use require company and legal review before production use."},
};
function writeMeta(selector:string, attribute:string, value:string){let element=document.querySelector<HTMLMetaElement>(selector);if(!element){element=document.createElement("meta");document.head.appendChild(element)}element.setAttribute(attribute,value)}
function Metadata(){
  const [path]=useLocation();
  useEffect(()=>{
    const product=path.match(/^\/products\/([^/]+)$/)?.[1];
    const solution=path.match(/^\/solutions\/([^/]+)$/)?.[1];
    const industry=path.match(/^\/industries\/([^/]+)$/)?.[1];
    const p=products.find(x=>x.slug===product);const s=solutions.find(x=>x.slug===solution);const i=industries.find(x=>x.slug===industry);
    const meta:Meta=p?{title:`${p.name} | Quadritech Solutions`,description:p.summary}:s?{title:`${s.title} | Quadritech Solutions`,description:s.intro}:i?{title:`${i.title} | Quadritech Solutions`,description:i.intro}:fixedMeta[path]||{title:"Page not found | Quadritech Solutions",description:"The requested Quadritech Solutions page could not be found."};
    document.title=meta.title;writeMeta('meta[name="description"]',"content",meta.description);writeMeta('meta[property="og:title"]',"content",meta.title);writeMeta('meta[property="og:description"]',"content",meta.description);
    const isAdminRoute=path==="/admin"||path.startsWith("/admin/");
    let robots=document.querySelector<HTMLMetaElement>('meta[name="robots"]');
    if(isAdminRoute){if(!robots){robots=document.createElement("meta");robots.name="robots";document.head.appendChild(robots)}robots.content="noindex, nofollow, noarchive"}else robots?.remove();
  },[path]);
  return null;
}
export default function App(){return <><Metadata/><Switch>
  <Route path="/" component={HomePage}/><Route path="/products" component={ProductsPage}/><Route path="/products/:slug">{params=><ProductPage slug={params.slug}/>}</Route>
  <Route path="/solutions">{()=> <PortfolioIndex type="solution"/>}</Route><Route path="/solutions/:slug">{params=><PortfolioPageView slug={params.slug} type="solution"/>}</Route>
  <Route path="/industries">{()=> <PortfolioIndex type="industry"/>}</Route><Route path="/industries/:slug">{params=><PortfolioPageView slug={params.slug} type="industry"/>}</Route>
  <Route path="/company">{()=> <ContentPage kind="company"/>}</Route><Route path="/company/mission">{()=> <ContentPage kind="mission"/>}</Route><Route path="/company/leadership">{()=> <ContentPage kind="leadership"/>}</Route><Route path="/company/careers">{()=> <ContentPage kind="careers"/>}</Route><Route path="/company/newsroom">{()=> <ContentPage kind="newsroom"/>}</Route>
  <Route path="/technology">{()=> <ContentPage kind="technology"/>}</Route><Route path="/developers">{()=> <ContentPage kind="developers"/>}</Route><Route path="/resources">{()=> <ContentPage kind="resources"/>}</Route><Route path="/contact" component={ContactPage}/><Route path="/admin/workspace" component={WorkspaceGatePage}/>
  <Route path="/admin/login" component={LoginPage}/>
  <Route path="/admin/dashboard" component={DashboardPage}/>
  <Route path="/admin/products/:productId">{params=><ProductLauncherPage productId={params.productId}/>}</Route>
  <Route path="/admin" component={CommandCenterPage}/><Route path="/privacy">{()=> <ContentPage kind="privacy"/>}</Route><Route path="/cookies">{()=> <ContentPage kind="cookies"/>}</Route><Route path="/terms">{()=> <ContentPage kind="terms"/>}</Route>
  <Route path="/admin/identity" component={IdentityReadinessPage}/>
  <Route component={NotFoundPage}/>
</Switch></>}
