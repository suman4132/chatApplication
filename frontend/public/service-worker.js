// frontend/public/service-worker.js

self.addEventListener("install", (event) => {
  console.log("Service Worker: Installed");
  self.skipWaiting(); // Activate new service worker as soon as it's fetched
});

self.addEventListener("activate", (event) => {
  console.log("Service Worker: Activated");
});

self.addEventListener("push", (event) => {
  const data = event.data.json();
  console.log("Push received: ", data);

  const options = {
    body: data.body,
    icon: data.icon,
    data: {
      chatId: data.data.chatId,
    },
  };

  event.waitUntil(self.registration.showNotification(data.title, options));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(
    clients.openWindow(`/?chatId=${event.notification.data.chatId}`) // Open chat when notification is clicked
  );
});