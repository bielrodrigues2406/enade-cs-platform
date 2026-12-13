// The offline builder embeds these resources. Use an assets base URL for deployment.
export const media:Record<string,string>=new Proxy({}, {get:(_,key)=>'assets/'+String(key)});
