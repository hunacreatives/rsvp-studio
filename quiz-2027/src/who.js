// shared by the page and by the server that writes the email
const SITE='thersvpstudio.com/2027',cap=q=>q[0].toUpperCase()+q.slice(1);
const A27=[...G27.flatMap((g,i)=>g[2].map((c,j)=>({n:c[0],line:c[2],verb:c[3],g:i,j}))),...Object.entries(NEW27).map(([n,[line,verb,g]],j)=>({n,line,verb,g,j}))],I27=n=>A27.findIndex(c=>c.n==n);
const THEY=v=>v.replace(/^is /,'are ').replace(/^has /,'have ').replace(/^goes /,'go ').replace(/^always shows/,'always show').replace(/^(\w+?)s /,(m,a)=>a=='alway'?m:a+' '),YOU=v=>THEY(v).replace('like they belong','like you belong');
// The Good Friend -> good-friend, as in thersvpstudio.com/2027/good-friend
const slug=n=>n.toLowerCase().replace(/[^a-z0-9]+/g,'-');
