const {
    Client,
    ActivityType,
    ButtonBuilder,
    ButtonStyle,
    GatewayIntentBits,
    EmbedBuilder,
    ActionRowBuilder,
    Partials,
    SlashCommandBuilder,
    REST,
    Routes,
    PermissionFlagsBits,
    ModalBuilder,
    TextInputBuilder,
    TextInputStyle,
} = require('discord.js');
const axios = require('axios');
const info = require('./config.js')

// Emojis
const offline = `🔴`
const online = `🟢`
const java_emoji = `💎`
const bedrock_emoji = `🛡️`
const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMembers,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
    ],
    partials: [Partials.GuildMember],
});

client.login(info.token).catch(error => {
    console.log(`❌ Login failed: You forgot to write a valid [token]`);
    console.error(error);
    process.exit(1);
});

client.once("ready", () => {
    console.log("✅ Bot is Ready!");
    console.log("Code by Abo876");
    console.log(`Logged in as: ${client.user.tag}`);
    console.log(`-> Servers / Members: ${client.guilds.cache.size} server / ${client.users.cache.size} member`);
    
    // Set bot activity
    client.user.setActivity('Minecraft servers', { type: ActivityType.Watching });
    
    
});



function createStatusEmbed(javaData, bedrockData) {
    const hostname = info.ip;
    const portj = info.port;
    const portb = info.bedrock_port;
    
    const javaOnline = javaData?.online || false;
    const bedrockOnline = bedrockData?.online || false;
    
    let title, color;
    
    // Determine overall status
    if (javaOnline && bedrockOnline) {
        title = `** ${online} | Server is Online **`;
        color = 0x00ff00; // Green
    } else if (javaOnline || bedrockOnline) {
        title = `** ${online} | Server is Partially Online **`;
        color = 0xffaa00; // Orange
    } else {
        title = `** ${offline} | Server is Offline **`;
        color = 0xff0000; // Red
    }
    
    const embed = new EmbedBuilder()
        .setTitle(title)
        .setTimestamp()
        .setColor(color)
        .setFooter({ 
            text: `Server: ${hostname} • Updated`,
            iconURL: client.user.displayAvatarURL()
        });
    
    // Java field
    if (javaOnline) {
        const version = javaData.version || 'Unknown';
        const players = `${javaData.players?.online || 0}/${javaData.players?.max || 0}`;
        const motd = javaData.motd?.clean?.[0] || 'No MOTD';
        
        embed.addFields({
            name: `${java_emoji} Java`,
            value: `**Status:** Online ${online}\n**IP:** ${hostname}\n**Port:** ${portj}\n**Version:** ${version}\n**Players:** ${players}\n**MOTD:** ${motd.substring(0, 50)}${motd.length > 50 ? '...' : ''}`,
            inline: true
        });
    } else {
        embed.addFields({
            name: `${java_emoji} Java`,
            value: `**Status:** Offline ${offline}\n**IP:** ${hostname}\n**Port:** ${portj}`,
            inline: true
        });
    }
    
    // Bedrock field
    if (bedrockOnline) {
        const version = bedrockData.version || 'Unknown';
        const players = `${bedrockData.players?.online || 0}/${bedrockData.players?.max || 0}`;
        const motd = bedrockData.motd?.clean?.[0] || 'No MOTD';
        
        embed.addFields({
            name: `${bedrock_emoji} Bedrock`,
            value: `**Status:** Online ${online}\n**IP:** ${hostname}\n**Port:** ${portb}\n**Version:** ${version}\n**Players:** ${players}\n**MOTD:** ${motd.substring(0, 50)}${motd.length > 50 ? '...' : ''}`,
            inline: true
        });
    } else {
        embed.addFields({
            name: `${bedrock_emoji} Bedrock`,
            value: `**Status:** Offline ${offline}\n**IP:** ${hostname}\n**Port:** ${portb}`,
            inline: true
        });
    }
    
    // Add player list if available and not too long
    if (javaOnline && javaData.players?.list && javaData.players.list.length > 0) {
        const playerList = javaData.players.list.slice(0, 10).map(p => p.name).join(', ');
        embed.addFields({
            name: '👥 Online Players',
            value: `${playerList}${javaData.players.list.length > 10 ? ` and ${javaData.players.list.length - 10} more...` : ''}`,
            inline: false
        });
    }
    
    return embed;
}
const cooldowns = new Map();
client.on('messageCreate', async message => {
    if (message.author.bot) return;
    const mcstring = [`mc`, `ip`];
    
    // Original server status commands
    if (!mcstring.some(string => message.content.toLowerCase().startsWith(string))) return;
    
    // Rate limiting (5 seconds cooldown per user)
    const userId = message.author.id;
    const now = Date.now();
    const cooldownAmount = 5000; // 5 seconds
    
    if (cooldowns.has(userId)) {
        const expirationTime = cooldowns.get(userId) + cooldownAmount;
        
        if (now < expirationTime) {
            const timeLeft = (expirationTime - now) / 1000;
            return message.reply(`⏰ Please wait ${timeLeft.toFixed(1)} more seconds before using this command again.`);
        }
    }
    
    cooldowns.set(userId, now);
    setTimeout(() => cooldowns.delete(userId), cooldownAmount);
    
    // Show typing indicator
    await message.channel.sendTyping();
    
    try {
        // Fetch both Java and Bedrock data concurrently with timeout
        const [responsej, responseb] = await Promise.allSettled([
            axios.get(`https://api.mcsrvstat.us/3/${info.ip}:${info.port}`, { timeout: 10000 }),
            axios.get(`https://api.mcsrvstat.us/bedrock/3/${info.ip}:${info.bedrock_port}`, { timeout: 10000 })
        ]);
        
        // Handle API responses
        const javaData = responsej.status === 'fulfilled' ? responsej.value.data : null;
        const bedrockData = responseb.status === 'fulfilled' ? responseb.value.data : null;
        
        // Check if both APIs failed
        if (!javaData && !bedrockData) {
            return message.channel.send({
                embeds: [new EmbedBuilder()
                    .setTitle(`${offline} Unable to Check Server`)
                    .setDescription('❌ Could not connect to the server status API. Please try again later.')
                    .setColor(0xff0000)
                    .setTimestamp()]
            });
        }
        
        // Create and send the embed
        const embed = createStatusEmbed(javaData, bedrockData);
        
        // Add refresh button
        const refreshButton = new ButtonBuilder()
            .setCustomId('refresh_status')
            .setLabel('🔄 Refresh')
            .setStyle(ButtonStyle.Secondary);
        
        const row = new ActionRowBuilder()
            .addComponents(refreshButton);
        
        const sentMessage = await message.channel.send({
            embeds: [embed],
            components: [row]
        });
        
        // Handle button interaction
        const filter = i => i.customId === 'refresh_status' && i.user.id === message.author.id;
        const collector = sentMessage.createMessageComponentCollector({ filter, time: 60000 });
        
        collector.on('collect', async i => {
            await i.deferUpdate();
            
            try {
                const [newResponsej, newResponseb] = await Promise.allSettled([
                    axios.get(`https://api.mcsrvstat.us/3/${info.ip}:${info.port}`, { timeout: 10000 }),
                    axios.get(`https://api.mcsrvstat.us/bedrock/3/${info.ip}:${info.bedrock_port}`, { timeout: 10000 })
                ]);
                
                const newJavaData = newResponsej.status === 'fulfilled' ? newResponsej.value.data : null;
                const newBedrockData = newResponseb.status === 'fulfilled' ? newResponseb.value.data : null;
                
                if (!newJavaData && !newBedrockData) {
                    return i.followUp({ 
                        content: '❌ Could not refresh server status. API might be down.',
                        ephemeral: true 
                    });
                }
                
                const newEmbed = createStatusEmbed(newJavaData, newBedrockData);
                await i.editReply({ embeds: [newEmbed], components: [row] });
                
            } catch (error) {
                console.error('Error refreshing status:', error);
                await i.followUp({ 
                    content: '❌ Error refreshing server status.',
                    ephemeral: true 
                });
            }
        });
        
        collector.on('end', () => {
            // Disable button after timeout
            refreshButton.setDisabled(true);
            sentMessage.edit({ 
                embeds: [embed], 
                components: [new ActionRowBuilder().addComponents(refreshButton)] 
            }).catch(() => {}); // Ignore errors if message was deleted
        });
        
    } catch (error) {
        console.error('Error in messageCreate:', error);
        message.channel.send({
            embeds: [new EmbedBuilder()
                .setTitle(`${offline} Error`)
                .setDescription('❌ An unexpected error occurred while checking the server status.')
                .setColor(0xff0000)
                .setTimestamp()]
        });
    }
});
