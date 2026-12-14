import { MdMail, MdArchitecture, MdSmartphone } from "react-icons/md";

export default function PainPointsSection() {
  return (
    <section className="py-20 px-margin-mobile md:px-margin-desktop max-w-7xl mx-auto">
      <div className="text-center mb-16">
        <h2 className="typo-headline-lg text-on-surface">Sound familiar?</h2>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 md:gap-6">
        <div className="bg-[#141720] rounded-[16px] p-6 border border-[#2D3245] flex flex-col items-start">
          <div className="w-10 h-10 rounded-full bg-error-container/20 flex items-center justify-center mb-4">
            <MdMail className="text-error text-xl" />
          </div>
          <h3 className="typo-headline-md text-on-surface mb-2">
            Your boss sends a .msg file
          </h3>
          <p className="typo-body-md text-on-surface-variant">
            And you&apos;re on a Mac. Don&apos;t waste time hunting for an
            Outlook viewer.
          </p>
        </div>
        <div className="bg-[#141720] rounded-[16px] p-6 border border-[#2D3245] flex flex-col items-start">
          <div className="w-10 h-10 rounded-full bg-secondary-container/20 flex items-center justify-center mb-4">
            <MdArchitecture className="text-secondary text-xl" />
          </div>
          <h3 className="typo-headline-md text-on-surface mb-2">
            Client sends .dwg blueprints
          </h3>
          <p className="typo-body-md text-on-surface-variant">
            You just need to see them, not edit them. Skip the $1000 software.
          </p>
        </div>
        <div className="bg-[#141720] rounded-[16px] p-6 border border-[#2D3245] flex flex-col items-start">
          <div className="w-10 h-10 rounded-full bg-tertiary-container/20 flex items-center justify-center mb-4">
            <MdSmartphone className="text-tertiary text-xl" />
          </div>
          <h3 className="typo-headline-md text-on-surface mb-2">
            iPhone photos in .heic format
          </h3>
          <p className="typo-body-md text-on-surface-variant">
            They won&apos;t open on your Windows PC. Drop them here to view and
            convert.
          </p>
        </div>
      </div>
    </section>
  );
}
