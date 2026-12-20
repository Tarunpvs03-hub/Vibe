import { prisma } from './client.js';
import bcrypt from 'bcryptjs';

async function seed() {
  console.log('🌱 Seeding database...');

  // Clean up
  await prisma.roomPad.deleteMany();
  await prisma.channelMessage.deleteMany();
  await prisma.message.deleteMany();
  await prisma.channelMember.deleteMany();
  await prisma.channel.deleteMany();
  await prisma.friendship.deleteMany();
  await prisma.refreshToken.deleteMany();
  await prisma.user.deleteMany();

  // Create demo users
  const passwordHash = await bcrypt.hash('password123', 12);

  const users = await Promise.all([
    prisma.user.create({
      data: {
        username: 'alex_dev',
        email: 'alex@vibe.app',
        passwordHash,
        displayName: 'Alex Chen',
        bio: 'Full-stack developer | Coffee enthusiast ☕',
        avatarUrl: 'https://api.dicebear.com/7.x/avataaars/svg?seed=alex',
        isOnline: true,
      },
    }),
    prisma.user.create({
      data: {
        username: 'sarah_ui',
        email: 'sarah@vibe.app',
        passwordHash,
        displayName: 'Sarah Kim',
        bio: 'UI/UX Designer | Making the web beautiful ✨',
        avatarUrl: 'https://api.dicebear.com/7.x/avataaars/svg?seed=sarah',
        isOnline: false,
      },
    }),
    prisma.user.create({
      data: {
        username: 'mike_ops',
        email: 'mike@vibe.app',
        passwordHash,
        displayName: 'Mike Johnson',
        bio: 'DevOps engineer | Infrastructure & automation 🛠️',
        avatarUrl: 'https://api.dicebear.com/7.x/avataaars/svg?seed=mike',
        isOnline: true,
      },
    }),
    prisma.user.create({
      data: {
        username: 'priya_data',
        email: 'priya@vibe.app',
        passwordHash,
        displayName: 'Priya Patel',
        bio: 'Data scientist | Turning data into stories 📊',
        avatarUrl: 'https://api.dicebear.com/7.x/avataaars/svg?seed=priya',
        isOnline: false,
      },
    }),
  ]);

  const [alex, sarah, mike, priya] = users;

  // Create friendships
  await prisma.friendship.createMany({
    data: [
      { initiatorId: alex.id, receiverId: sarah.id, status: 'ACCEPTED' },
      { initiatorId: alex.id, receiverId: mike.id, status: 'ACCEPTED' },
      { initiatorId: priya.id, receiverId: alex.id, status: 'PENDING' },
    ],
  });

  // Create channels
  const generalChannel = await prisma.channel.create({
    data: {
      name: 'general',
      description: 'General discussions and announcements',
      isPrivate: false,
    },
  });

  const devChannel = await prisma.channel.create({
    data: {
      name: 'dev-chat',
      description: 'All things development',
      isPrivate: false,
    },
  });

  const designChannel = await prisma.channel.create({
    data: {
      name: 'design',
      description: 'UI/UX design discussions',
      isPrivate: false,
    },
  });

  // Add members to channels
  await prisma.channelMember.createMany({
    data: [
      { channelId: generalChannel.id, userId: alex.id, role: 'OWNER' },
      { channelId: generalChannel.id, userId: sarah.id },
      { channelId: generalChannel.id, userId: mike.id },
      { channelId: generalChannel.id, userId: priya.id },
      { channelId: devChannel.id, userId: alex.id, role: 'OWNER' },
      { channelId: devChannel.id, userId: mike.id },
      { channelId: designChannel.id, userId: sarah.id, role: 'OWNER' },
      { channelId: designChannel.id, userId: alex.id },
    ],
  });

  // Seed channel messages
  await prisma.channelMessage.createMany({
    data: [
      { channelId: generalChannel.id, senderId: alex.id, content: 'Hey everyone! Welcome to Vibe 🎉' },
      { channelId: generalChannel.id, senderId: sarah.id, content: 'This looks amazing! Love the UI 🔥' },
      { channelId: generalChannel.id, senderId: mike.id, content: 'Socket.io real-time is so smooth here' },
      { channelId: devChannel.id, senderId: alex.id, content: 'Prisma + PostgreSQL combo is 🔥\n```js\nconst pad = await prisma.roomPad.upsert({\n  where: { roomKey },\n  update: { content },\n  create: { roomKey, content },\n});\n```' },
      { channelId: devChannel.id, senderId: mike.id, content: 'Agreed! Check out the **Live Pad** button in the top-right to co-edit sprint notes.' },
      { channelId: designChannel.id, senderId: sarah.id, content: 'Updated the Obsidian & Teal workspace palette ✨' },
    ],
  });

  // Seed collaborative Room Pad for #general
  await prisma.roomPad.create({
    data: {
      roomKey: `channel:${generalChannel.id}`,
      updatedById: alex.id,
      updatedByName: 'Alex Chen',
      content: [
        '# 🚀 Sprint Notes — #general',
        '',
        '- [x] Real-time Socket.io channels & DMs',
        '- [x] Code snippet blocks with 1-click copy',
        '- [ ] Co-edit this Live Pad — changes sync in real time!',
        '',
        'Tip: Click "Share to Chat" below to drop a snapshot into the feed.',
      ].join('\n'),
    },
  });

  // Seed DMs
  await prisma.message.createMany({
    data: [
      { senderId: alex.id, receiverId: sarah.id, content: 'Hey Sarah! Great work on the design' },
      { senderId: sarah.id, receiverId: alex.id, content: 'Thanks Alex! Your backend code is super clean 🙌' },
      { senderId: alex.id, receiverId: mike.id, content: 'Mike, can you review the Docker config?' },
      { senderId: mike.id, receiverId: alex.id, content: 'On it! Will check tonight 👍' },
    ],
  });

  console.log('✅ Database seeded successfully!');
  console.log('\nDemo credentials:');
  console.log('  Email: alex@vibe.app | Password: password123');
  console.log('  Email: sarah@vibe.app | Password: password123');
  console.log('  Email: mike@vibe.app | Password: password123');

  await prisma.$disconnect();
}

seed().catch((e) => {
  console.error('❌ Seed failed:', e);
  prisma.$disconnect();
  process.exit(1);
});
