/** @type {import('next').NextConfig} */
module.exports={
  experimental:{serverComponentsExternalPackages:['@prisma/client','bcryptjs','nodemailer'],staleTimes:{dynamic:0,static:180}},
  async headers(){
    return [
      // Service worker script must never be HTTP-cached, or phones keep
      // running an old worker that serves stale shells after deploys.
      {source:'/sw.js',headers:[{key:'Cache-Control',value:'no-cache, no-store, must-revalidate'}]},
      // HTML/RSC pages: always revalidate so a phone never runs a shell
      // from an older deploy than its JS chunks. Static chunks stay
      // immutable-cached by Next/Vercel defaults.
      {source:'/:path((?!_next/static|api/).*)',headers:[{key:'Cache-Control',value:'no-store, must-revalidate'}]},
    ];
  },
};
