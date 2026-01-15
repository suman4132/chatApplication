// frontend/src/lib/pushNotifications.js
import { axiosInstance } from "./axios";

const publicVapidKey = import.meta.env.VITE_VAPID_PUBLIC_KEY;

function urlBase64ToUint8Array(base64String) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");

  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);

  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export async function registerServiceWorkerAndSubscribe() {
  if (!("serviceWorker" in navigator) || !("PushManager" in window)) {
    console.warn("Push notifications not supported");
    return;
  }

  try {
    const register = await navigator.serviceWorker.register("/service-worker.js");
    console.log("Service Worker Registered!");

    const subscription = await register.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(publicVapidKey),
    });
    console.log("Push Subscription:", subscription);

    // Send subscription to your backend
    await axiosInstance.post("/notifications/subscribe", { subscription });
    console.log("Push subscription sent to backend");
    return subscription;
  } catch (error) {
    console.error("Push subscription failed: ", error);
  }
}

export async function unsubscribeFromNotifications() {
  if (!("serviceWorker" in navigator)) {
    return;
  }

  const registration = await navigator.serviceWorker.ready;
  const subscription = await registration.pushManager.getSubscription();

  if (subscription) {
    await subscription.unsubscribe();
    console.log("Push unsubscribed!");
    // You might want to notify your backend to remove this subscription
    // await axiosInstance.post("/notifications/unsubscribe", { endpoint: subscription.endpoint });
  }
}
