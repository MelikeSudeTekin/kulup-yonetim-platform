import {
  AnnouncementAudience,
  ApplicationStatus,
  ClubMembershipRole,
  ClubStatus,
  EventStatus,
  EventVisibility,
  MeetingStatus,
  MembershipStatus,
  NotificationType,
  PrismaClient,
  SurveyStatus,
  TaskPriority,
  TaskStatus,
  UserRole,
} from "@prisma/client";

export async function seedDatabase(prisma: PrismaClient) {
  const university = await prisma.university.upsert({
    where: { slug: "ornek-universitesi" },
    update: {
      name: "Örnek Üniversitesi",
      domain: "ornek.edu.tr",
      timezone: "Europe/Istanbul",
      isActive: true,
    },
    create: {
      name: "Örnek Üniversitesi",
      slug: "ornek-universitesi",
      domain: "ornek.edu.tr",
      timezone: "Europe/Istanbul",
      isActive: true,
    },
  });

  const adminUser = await prisma.user.upsert({
    where: { email: "admin@ornek.edu.tr" },
    update: {
      fullName: "Sistem Yöneticisi",
      role: UserRole.ADMIN,
      universityId: university.id,
      isActive: true,
    },
    create: {
      universityId: university.id,
      email: "admin@ornek.edu.tr",
      fullName: "Sistem Yöneticisi",
      role: UserRole.ADMIN,
      isActive: true,
    },
  });

  const coordinatorUser = await prisma.user.upsert({
    where: { email: "sks.koordinator@ornek.edu.tr" },
    update: {
      fullName: "SKS Koordinatörü",
      role: UserRole.COORDINATOR,
      universityId: university.id,
      isActive: true,
    },
    create: {
      universityId: university.id,
      email: "sks.koordinator@ornek.edu.tr",
      fullName: "SKS Koordinatörü",
      role: UserRole.COORDINATOR,
      isActive: true,
    },
  });

  const managerUser = await prisma.user.upsert({
    where: { email: "kulup.baskani@ornek.edu.tr" },
    update: {
      fullName: "Ayşe Demir",
      studentNumber: "20230001",
      department: "Bilgisayar Mühendisliği",
      role: UserRole.STUDENT,
      universityId: university.id,
      isActive: true,
    },
    create: {
      universityId: university.id,
      email: "kulup.baskani@ornek.edu.tr",
      fullName: "Ayşe Demir",
      studentNumber: "20230001",
      department: "Bilgisayar Mühendisliği",
      role: UserRole.STUDENT,
      isActive: true,
    },
  });

  const memberUser = await prisma.user.upsert({
    where: { email: "ogrenci@ornek.edu.tr" },
    update: {
      fullName: "Mehmet Kaya",
      studentNumber: "20240042",
      department: "Endüstri Mühendisliği",
      role: UserRole.STUDENT,
      universityId: university.id,
      isActive: true,
    },
    create: {
      universityId: university.id,
      email: "ogrenci@ornek.edu.tr",
      fullName: "Mehmet Kaya",
      studentNumber: "20240042",
      department: "Endüstri Mühendisliği",
      role: UserRole.STUDENT,
      isActive: true,
    },
  });

  const softwareClub = await prisma.club.upsert({
    where: {
      universityId_slug: {
        universityId: university.id,
        slug: "yazilim-kulubu",
      },
    },
    update: {
      name: "Yazılım ve Açık Kaynak Kulübü",
      description:
        "Kampüs genelinde yazılım geliştirme, açık kaynak kültürü ve teknik atölyeler düzenleyen öğrenci kulübü.",
      category: "Teknoloji",
      contactEmail: "yazilim@ornek.edu.tr",
      status: ClubStatus.ACTIVE,
    },
    create: {
      universityId: university.id,
      name: "Yazılım ve Açık Kaynak Kulübü",
      slug: "yazilim-kulubu",
      description:
        "Kampüs genelinde yazılım geliştirme, açık kaynak kültürü ve teknik atölyeler düzenleyen öğrenci kulübü.",
      category: "Teknoloji",
      contactEmail: "yazilim@ornek.edu.tr",
      status: ClubStatus.ACTIVE,
    },
  });

  const photoClub = await prisma.club.upsert({
    where: {
      universityId_slug: {
        universityId: university.id,
        slug: "fotografcilik-kulubu",
      },
    },
    update: {
      name: "Fotoğrafçılık Kulübü",
      description:
        "Kampüs içi ve dışı fotoğraf gezileri, sergi ve temel kompozisyon eğitimleri düzenler.",
      category: "Kültür ve Sanat",
      contactEmail: "fotograf@ornek.edu.tr",
      status: ClubStatus.ACTIVE,
    },
    create: {
      universityId: university.id,
      name: "Fotoğrafçılık Kulübü",
      slug: "fotografcilik-kulubu",
      description:
        "Kampüs içi ve dışı fotoğraf gezileri, sergi ve temel kompozisyon eğitimleri düzenler.",
      category: "Kültür ve Sanat",
      contactEmail: "fotograf@ornek.edu.tr",
      status: ClubStatus.ACTIVE,
    },
  });

  await prisma.clubMembership.upsert({
    where: {
      clubId_userId: {
        clubId: softwareClub.id,
        userId: managerUser.id,
      },
    },
    update: {
      role: ClubMembershipRole.MANAGER,
      title: "Kulüp Başkanı",
      status: MembershipStatus.ACTIVE,
    },
    create: {
      clubId: softwareClub.id,
      userId: managerUser.id,
      role: ClubMembershipRole.MANAGER,
      title: "Kulüp Başkanı",
      status: MembershipStatus.ACTIVE,
    },
  });

  await prisma.clubMembership.upsert({
    where: {
      clubId_userId: {
        clubId: softwareClub.id,
        userId: memberUser.id,
      },
    },
    update: {
      role: ClubMembershipRole.MEMBER,
      status: MembershipStatus.ACTIVE,
    },
    create: {
      clubId: softwareClub.id,
      userId: memberUser.id,
      role: ClubMembershipRole.MEMBER,
      status: MembershipStatus.ACTIVE,
    },
  });

  const existingPendingApp = await prisma.membershipApplication.findFirst({
    where: {
      clubId: photoClub.id,
      userId: memberUser.id,
      status: ApplicationStatus.PENDING,
    },
  });

  if (!existingPendingApp) {
    await prisma.membershipApplication.create({
      data: {
        clubId: photoClub.id,
        userId: memberUser.id,
        motivation:
          "Kampüs fotoğraf gezilerine katılmak ve temel teknikleri öğrenmek istiyorum.",
        status: ApplicationStatus.PENDING,
      },
    });
  }

  const mainHall = await prisma.eventVenue.upsert({
    where: {
      universityId_name: {
        universityId: university.id,
        name: "Ana Konferans Salonu",
      },
    },
    update: {
      building: "Merkez Kültür Merkezi",
      roomCode: "MKM-01",
      capacity: 250,
      isActive: true,
    },
    create: {
      universityId: university.id,
      name: "Ana Konferans Salonu",
      building: "Merkez Kültür Merkezi",
      roomCode: "MKM-01",
      capacity: 250,
      isActive: true,
    },
  });

  const amfi101 = await prisma.eventVenue.upsert({
    where: {
      universityId_name: {
        universityId: university.id,
        name: "B Blok Amfi 101",
      },
    },
    update: {
      building: "Mühendislik B Blok",
      roomCode: "B-101",
      capacity: 120,
      isActive: true,
    },
    create: {
      universityId: university.id,
      name: "B Blok Amfi 101",
      building: "Mühendislik B Blok",
      roomCode: "B-101",
      capacity: 120,
      isActive: true,
    },
  });

  const gitWorkshop = await prisma.event.upsert({
    where: {
      clubId_slug: {
        clubId: softwareClub.id,
        slug: "git-ve-acik-kaynak-atolyesi",
      },
    },
    update: {
      title: "Git ve Açık Kaynak Atölyesi",
      venueId: amfi101.id,
      status: EventStatus.PUBLISHED,
      visibility: EventVisibility.PUBLIC,
    },
    create: {
      universityId: university.id,
      clubId: softwareClub.id,
      venueId: amfi101.id,
      createdById: managerUser.id,
      title: "Git ve Açık Kaynak Atölyesi",
      slug: "git-ve-acik-kaynak-atolyesi",
      description:
        "Sürüm kontrol temelleri, pull request akışları ve açık kaynak projelere ilk katkı atölyesi.",
      startsAt: new Date("2026-12-22T11:00:00.000Z"),
      endsAt: new Date("2026-12-22T13:00:00.000Z"),
      capacity: 100,
      status: EventStatus.PUBLISHED,
      visibility: EventVisibility.PUBLIC,
    },
  });

  await prisma.event.upsert({
    where: {
      clubId_slug: {
        clubId: photoClub.id,
        slug: "kis-kampus-fotograf-sergisi",
      },
    },
    update: {
      title: "Kış Kampüs Fotoğraf Sergisi",
      venueId: mainHall.id,
      status: EventStatus.PUBLISHED,
      visibility: EventVisibility.PUBLIC,
    },
    create: {
      universityId: university.id,
      clubId: photoClub.id,
      venueId: mainHall.id,
      createdById: coordinatorUser.id,
      title: "Kış Kampüs Fotoğraf Sergisi",
      slug: "kis-kampus-fotograf-sergisi",
      description:
        "Öğrencilerin kampüste çektiği kış temalı fotoğraflardan oluşan açık sergi.",
      startsAt: new Date("2026-12-23T10:00:00.000Z"),
      endsAt: new Date("2026-12-23T14:00:00.000Z"),
      capacity: 200,
      status: EventStatus.PUBLISHED,
      visibility: EventVisibility.PUBLIC,
    },
  });

  const existingAnnouncement = await prisma.announcement.findFirst({
    where: {
      clubId: softwareClub.id,
      title: "Güz Dönemi Atölye Takvimi Yayında",
    },
  });

  if (!existingAnnouncement) {
    await prisma.announcement.create({
      data: {
        universityId: university.id,
        clubId: softwareClub.id,
        authorId: managerUser.id,
        title: "Güz Dönemi Atölye Takvimi Yayında",
        content:
          "Bu dönem düzenlenecek teknik atölyelerin tarihleri ve mekan bilgileri ortak takvim üzerinden paylaşılmıştır.",
        audience: AnnouncementAudience.PUBLIC,
        isPinned: true,
        publishedAt: new Date("2026-12-16T08:00:00.000Z"),
      },
    });
  }

  const existingMeeting = await prisma.meeting.findFirst({
    where: {
      clubId: softwareClub.id,
      title: "Aralık Ayı Yönetim Kurulu Toplantısı",
    },
  });

  if (!existingMeeting) {
    const meeting = await prisma.meeting.create({
      data: {
        clubId: softwareClub.id,
        createdById: managerUser.id,
        title: "Aralık Ayı Yönetim Kurulu Toplantısı",
        agenda: "Atölye planlaması, mekan rezervasyonu ve üye oryantasyonu.",
        summary: "Git atölyesi için B Blok Amfi 101 rezerve edildi.",
        scheduledAt: new Date("2026-12-15T14:00:00.000Z"),
        location: "Öğrenci Merkezi Toplantı Odası 2",
        status: MeetingStatus.COMPLETED,
      },
    });

    const decision = await prisma.meetingDecision.create({
      data: {
        meetingId: meeting.id,
        title: "Git Atölyesi Hazırlıklarının Tamamlanması",
        description:
          "Katılımcı formu ve örnek repo dokümantasyonu etkinlikten 3 gün önce hazırlanacak.",
      },
    });

    await prisma.task.create({
      data: {
        clubId: softwareClub.id,
        meetingId: meeting.id,
        decisionId: decision.id,
        assigneeId: memberUser.id,
        createdById: managerUser.id,
        title: "Atölye başlangıç dokümanını hazırla",
        description:
          "Katılımcılar için adım adım Git kurulum rehberini paylaş.",
        status: TaskStatus.IN_PROGRESS,
        priority: TaskPriority.HIGH,
        dueAt: new Date("2026-12-20T18:00:00.000Z"),
      },
    });
  }

  const existingNotification = await prisma.notification.findFirst({
    where: {
      userId: memberUser.id,
      title: "Yeni görev atandı",
    },
  });

  if (!existingNotification) {
    await prisma.notification.create({
      data: {
        userId: memberUser.id,
        type: NotificationType.TASK_ASSIGNED,
        title: "Yeni görev atandı",
        body: "Yazılım ve Açık Kaynak Kulübü içinde size yeni bir görev atandı.",
        linkUrl: "/gorevler",
        isRead: false,
      },
    });
  }

  const existingSurvey = await prisma.survey.findFirst({
    where: {
      clubId: softwareClub.id,
      eventId: gitWorkshop.id,
    },
  });

  if (!existingSurvey) {
    const survey = await prisma.survey.create({
      data: {
        clubId: softwareClub.id,
        eventId: gitWorkshop.id,
        createdById: managerUser.id,
        title: "Git ve Açık Kaynak Atölyesi Geri Bildirim Anketi",
        description:
          "Atölye içeriği ve süresi hakkında görüşlerinizi paylaşın.",
        status: SurveyStatus.PUBLISHED,
        questions: [
          {
            id: "q1",
            type: "rating",
            prompt: "Etkinliği genel olarak nasıl değerlendiriyorsunuz?",
          },
          {
            id: "q2",
            type: "text",
            prompt: "Bir sonraki atölyede hangi konuyu görmek istersiniz?",
          },
        ],
      },
    });

    await prisma.surveyResponse.upsert({
      where: {
        surveyId_respondentId: {
          surveyId: survey.id,
          respondentId: memberUser.id,
        },
      },
      update: {},
      create: {
        surveyId: survey.id,
        respondentId: memberUser.id,
        rating: 5,
        answers: {
          q1: 5,
          q2: "Docker ve CI/CD temelleri",
        },
      },
    });
  }

  const existingAudit = await prisma.auditLog.findFirst({
    where: {
      entityType: "University",
      entityId: university.id,
      action: "SEED_INITIALIZED",
    },
  });

  if (!existingAudit) {
    await prisma.auditLog.create({
      data: {
        universityId: university.id,
        actorId: adminUser.id,
        action: "SEED_INITIALIZED",
        entityType: "University",
        entityId: university.id,
        metadata: {
          source: "prisma/seed.ts",
        },
      },
    });
  }
}

async function main() {
  const prisma = new PrismaClient();
  try {
    await seedDatabase(prisma);
    console.log("Seed completed successfully.");
  } finally {
    await prisma.$disconnect();
  }
}

const isDirectExecution =
  typeof process !== "undefined" &&
  Array.isArray(process.argv) &&
  process.argv[1]?.includes("seed");

if (isDirectExecution) {
  main().catch((error) => {
    console.error("Seed failed:", error);
    process.exit(1);
  });
}
