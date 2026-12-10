import React,{useEffect,useState} from 'react';
import {Link,Navigate,useLocation} from 'react-router-dom';
import Demo,{demoNav} from '../pages/Demo';
import Workspace from '../pages/Workspace';
import '../mobility-shell.css';

// Keep visited views mounted so switching modes preserves planning and auth state.
// Authentication stays in Workspace memory, never in localStorage or the public demo.
export default function MobilityShell(){
 const {pathname}=useLocation();
 const path=pathname.replace(/\/+$/,'')||'/';
 const workspace=path==='/workspace';
 const demo=path==='/'||path==='/demo';
 const [visited,setVisited]=useState(()=>({demo,workspace}));
 const [tab,setTab]=useState('Book ride');
 useEffect(()=>{if(demo||workspace){setVisited(old=>({demo:old.demo||demo,workspace:old.workspace||workspace}));window.scrollTo(0,0);}},[demo,workspace]);
 if(!demo&&!workspace)return <Navigate to="/demo" replace/>;
 const selectTab=id=>{setTab(id);window.scrollTo(0,0);};
 return <div className="mx-shell">
  <aside className="mx-sidebar">
   <div className="mx-brand"><img src="/ridex.svg" alt=""/><div><strong>RideX</strong><small>URBAN MOBILITY LAB</small></div></div>
   <div className="mx-label">EXPLORE PLATFORM</div>
   <nav className="mx-nav" aria-label="RideX modes">
    <Link to="/demo" className={demo?'mx-link mx-active':'mx-link'} aria-current={demo?'page':undefined}><i className="ri-compass-3-line" aria-hidden="true"/><span><b>Explore demo</b><small>No sign-in required</small></span></Link>
    <Link to="/workspace" className={workspace?'mx-link mx-active':'mx-link'} aria-current={workspace?'page':undefined}><i className="ri-user-settings-line" aria-hidden="true"/><span><b>Connected workspace</b><small>Rider · Driver · Admin</small></span></Link>
   </nav>
   {demo&&<><div className="mx-label">DEMO TOOLS</div><nav className="mx-nav" aria-label="Demo tools">{demoNav.map(([id,icon,label])=><button type="button" key={id} className={`mx-link ${tab===id?'mx-active':''}`} aria-current={tab===id?'page':undefined} onClick={()=>selectTab(id)}><i className={icon} aria-hidden="true"/><span>{label}</span></button>)}</nav></>}
   <div className="mx-bottom"><span className="mx-status"><span/> {demo?'Public sandbox':'Account workspace'}</span><p>{demo?'Explore real places and simulated rides. Demo data expires.':'Account rides are saved separately. No real transport or payments.'}</p></div>
  </aside>
  <div className="mx-content">
   <div className="mx-view" hidden={!demo}>{(demo||visited.demo)&&<Demo embedded selectedTab={tab} onTabChange={setTab}/>}</div>
   <div className="mx-view" hidden={!workspace}>{(workspace||visited.workspace)&&<Workspace embedded/>}</div>
  </div>
 </div>;
}
