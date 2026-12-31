# Nginx na VPS (OVH) — blok /old-world/

Strona jest serwowana na hoście `vps-58be0c27.vps.ovh.net` z katalogu `~/old-world/dist/`
zbudowanego na serwerze. Konfiguracja żyje w `/etc/nginx/sites-enabled/marketpulse`
 (blok serwera dla tego hosta), przed catch-all `location / { return 403; }`:

```nginx
location = /old-world { return 301 /old-world/; }
location ^~ /old-world/ {
    alias /home/ubuntu/old-world/dist/;
    index index.html;
    try_files $uri $uri/ =404;
}
```

Wdrożenie (na serwerze): `git pull --ff-only`, `npm ci`, `ASTRO_BASE=/old-world/ npm run build`,
potem `sudo nginx -t && sudo systemctl reload nginx` po zmianie konfiguracji.
Kopia zapasowa konfiguracji przed wstawieniem bloku: `/tmp/marketpulse.bak.202612311600`.
