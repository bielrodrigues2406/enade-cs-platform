// Used in an Angular workspace. The local packager substitutes an offline map after ngc.
export const media:Record<string,string> = Object.fromEntries(
  ['sertao.webp','enem.webp','e46.png','e47.png','e48.png'].map(name=>[name,'assets/'+name])
);
