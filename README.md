### Custom domain

`mc2browser-lapis.cc.cd` is connected to production but still shows
`verification_required`. Its DNS provider returns NS records for the name instead of the
CNAME and `_freebuff `TXT a record that Sites asks for. Only the domain owner can change
that.

1. In **Sites → this site → Production → Domains**, copy the current CNAME target and
   the `_freebuff.mc2browser-lapis.cc.cd` TXT value. Production must stay published, or
   the domain stays offline even with correct DNS.
2. At the DNS provider, remove the conflicting NS records, add the CNAME and the TXT
   record, and set the CNAME to DNS-only if the provider proxies it.
3. Run the panel's connection check, then wait for DNS and HTTPS (up to 24–48 hours)
   before making the address primary.

Sites only accepts a subdomain, not an apex domain. Nothing in this build is
hostname-bound — assets are root-absolute and client URLs relative — so it serves the
same at any domain root.

### Sites notes

Each environment has its own R2 bucket, and only production is deployed; the preview
environment has no bucket or build. Sites appends its analytics beacon to HTML
navigations, so a browser copy of a client is the stored file plus that script; fetching
the URL directly returns the exact stored bytes.

## Hosting limits

- The generated clients and Java assets are about 290 MB in total; the largest is
  74.5 MiB. They are not committed. The Pages workflow downloads them, and the site artifact is under the
  1 GB Pages limit.
- GitHub Pages allows a 1 GB published site and a soft 100 GB/month bandwidth limit.
  A full 26.3 load is 74.5 MiB, so that is roughly 1,300 loads per month.
- Freebuff Sites and Cloudflare Pages cap a single static file at 25 MiB, so 26.3
  (74.5 MiB), 26.2 (73.3 MiB) and 1.21.11 (46.6 MiB) cannot be plain static assets
  there. This project gets around it on Freebuff Sites by serving the clients from R2
  (see above); static-only hosts such as Cloudflare Pages still cannot take them.
  The GitHub Pages deploy is the default for this reason.
- Netlify Drop works best under 50 MB total and can stall on files over 10 MB.
