var CACHE_NAME='drivesq-dashboard-v8';
var PRECACHE=[
  '/dashboard.html',
  '/icon-192.png',
  '/icon-512.png',
  'https://fonts.googleapis.com/css2?family=Oswald:wght@400;500;600;700&family=Inter:wght@400;500;600;700&family=Barlow+Condensed:wght@700;800&display=swap',
  'https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css',
  'https://cdn.jsdelivr.net/npm/bootstrap-icons@1.11.3/font/bootstrap-icons.css',
  'https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/js/bootstrap.bundle.min.js'
];

self.addEventListener('install',function(e){
  e.waitUntil(
    caches.open(CACHE_NAME).then(function(cache){
      return cache.addAll(PRECACHE);
    }).then(function(){return self.skipWaiting();})
  );
});

self.addEventListener('activate',function(e){
  e.waitUntil(
    caches.keys().then(function(names){
      return Promise.all(
        names.filter(function(n){return n!==CACHE_NAME;}).map(function(n){return caches.delete(n);})
      );
    }).then(function(){return self.clients.claim();})
  );
});

self.addEventListener('fetch',function(e){
  if(e.request.method!=='GET')return;
  var url=new URL(e.request.url);
  if(url.hostname.includes('supabase'))return;
  e.respondWith(
    fetch(e.request).then(function(resp){
      if(resp&&resp.status===200){
        var clone=resp.clone();
        caches.open(CACHE_NAME).then(function(cache){cache.put(e.request,clone);});
      }
      return resp;
    }).catch(function(){
      return caches.match(e.request);
    })
  );
});

/* ══ PUSH NOTIFICATIONS ══ */
self.addEventListener('push',function(e){
  var data={title:'DriveSQ',body:'You have a new notification',url:'/dashboard.html',icon:'/icon-192.png',badge:'/icon-192.png'};
  try{
    if(e.data){var parsed=e.data.json();data=Object.assign(data,parsed);}
  }catch(err){}
  e.waitUntil(
    self.registration.showNotification(data.title,{
      body:data.body,
      icon:data.icon,
      badge:data.badge,
      data:{url:data.url||'/dashboard.html'},
      vibrate:[200,100,200],
      requireInteraction:false,
      tag:data.tag||'drivesq-'+Date.now()
    })
  );
});

self.addEventListener('notificationclick',function(e){
  e.notification.close();
  var target=e.notification.data&&e.notification.data.url?e.notification.data.url:'/dashboard.html';
  e.waitUntil(
    clients.matchAll({type:'window',includeUncontrolled:true}).then(function(wins){
      for(var i=0;i<wins.length;i++){
        if(wins[i].url.includes('dashboard.html')&&'focus' in wins[i]){
          if(target.indexOf('#')>-1&&wins[i].navigate){return wins[i].navigate(target).then(function(c){return c&&c.focus?c.focus():wins[i].focus();}).catch(function(){return wins[i].focus();});}
          return wins[i].focus();
        }
      }
      return clients.openWindow(target);
    })
  );
});
