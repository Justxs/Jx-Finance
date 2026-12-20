import { Toaster as Sonner, type ToasterProps } from "sonner";

function Toaster(props: Readonly<ToasterProps>) {
  return (
    <Sonner
      className="toaster group font-sans!"
      toastOptions={{
        classNames: {
          toast:
            "group toast group-[.toaster]:rounded-xl! group-[.toaster]:border-2! group-[.toaster]:border-edge! group-[.toaster]:bg-card group-[.toaster]:font-semibold group-[.toaster]:text-foreground group-[.toaster]:shadow-pop-lg!",
          title: "group-[.toast]:font-semibold!",
          description: "group-[.toast]:font-normal group-[.toast]:text-muted-foreground",
          actionButton:
            "group-[.toast]:rounded-full! group-[.toast]:bg-primary group-[.toast]:font-bold group-[.toast]:text-primary-foreground",
          cancelButton:
            "group-[.toast]:rounded-full! group-[.toast]:bg-muted group-[.toast]:font-bold group-[.toast]:text-muted-foreground",
        },
      }}
      {...props}
    />
  );
}

export { Toaster };
