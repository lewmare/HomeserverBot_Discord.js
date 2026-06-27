export default {
  name: 'ready',
  once: true,

  execute(client) {
    console.log(`\n🤖  Logged in as ${client.user.tag}`);
    console.log(`📡  Serving ${client.guilds.cache.size} guild(s)\n`);

    client.user.setPresence({
      activities: [{ name: '🏠 Home Server', type: 3 }], // WATCHING
      status: 'online',
    });
  },
};
