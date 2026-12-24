import { createRoot } from 'react-dom/client'
import { ArrowUpRight } from 'lucide-react'
import '@fontsource-variable/inter-tight'
import './compare.css'
import { designs, designUrl } from './designs'

document.documentElement.removeAttribute('data-theme')
document.title='Hisabo · Compare designs'

function Comparison(){
  return <main className="comparison">
    <header><a href="/welcome/index.html"><img src="/favicon.svg" alt=""/>Hisabo</a>
      <a href="/welcome/index.html">Original page <ArrowUpRight size={17}/></a></header>
    <h1>Four ways into Hisabo.</h1>
    <section>{designs.map(({name,copy},i)=>{
      const url=designUrl(i)
      return <article key={name}>
        <div><span>0{i+1}</span><h2>{name}</h2><ArrowUpRight/></div>
        <p>{copy}</p>
        <div className="phone">
          <iframe title={name+' preview'} src={url+'&preview=1'} tabIndex={-1} inert/>
        </div>
        <a href={url} aria-label={'Open '+name}/>
      </article>
    })}</section>
  </main>
}
const root=createRoot(document.getElementById('root')!)
root.render(<Comparison/>)
if(import.meta.hot)import.meta.hot.dispose(()=>root.unmount())
