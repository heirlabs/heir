export default {
  id: 'memoir',
  name: 'Digital Memoir',
  description: 'Create lasting memories and messages for your beneficiaries',
  defaultDuration: 10000,
  steps: [
    {
      id: 'memoir-overview',
      text: "Your digital memoir preserves memories, wisdom, and personal messages for your beneficiaries. It's more than inheritance - it's your lasting legacy of love and guidance.",
      duration: 12000,
      target: '.memoir-container',
      action: 'highlight',
      tooltip: "Create lasting memories for your loved ones"
    },
    {
      id: 'memoir-sections',
      text: "Organize your memoir into sections: personal stories, life lessons, family history, business wisdom, or anything meaningful to you. Structure helps beneficiaries navigate your thoughts.",
      duration: 13000,
      target: '.memoir-sections',
      action: 'highlight',
      tooltip: "Organize your thoughts into meaningful sections"
    },
    {
      id: 'text-editor',
      text: "The rich text editor supports formatting, images, links, and media. Write naturally - you can always edit later. Your authentic voice is what matters most to your beneficiaries.",
      duration: 12000,
      target: '.memoir-text-editor',
      action: 'highlight',
      tooltip: "Rich editing tools for creating beautiful content"
    },
    {
      id: 'voice-recordings',
      text: "Add voice recordings to let beneficiaries hear your voice. Share stories, advice, or simple 'I love you' messages. Voice adds emotional connection that text alone cannot provide.",
      duration: 13000,
      target: '.voice-recording-section',
      action: 'highlight',
      tooltip: "Record your voice for personal connection"
    },
    {
      id: 'photo-memories',
      text: "Include photos and videos that tell your story. Family moments, achievements, travels, or everyday life - visual memories help beneficiaries remember and connect with you.",
      duration: 12000,
      target: '.photo-upload-section',
      action: 'highlight',
      tooltip: "Add photos and videos to preserve visual memories"
    },
    {
      id: 'private-messages',
      text: "Create private messages for specific beneficiaries. Personal advice, shared memories, or individual guidance shows each person how much they mean to you.",
      duration: 12000,
      target: '.private-messages-section',
      action: 'highlight',
      tooltip: "Personal messages for individual beneficiaries"
    },
    {
      id: 'memoir-encryption',
      text: "Your memoir is encrypted and secure. Only designated beneficiaries can access it, and only after inheritance conditions are met. Your privacy is protected until then.",
      duration: 12000,
      target: '.memoir-encryption-info',
      action: 'highlight',
      tooltip: "Your memoir is securely encrypted until inheritance"
    },
    {
      id: 'memoir-preview',
      text: "Preview how your memoir will appear to beneficiaries. You can see the layout, test audio playback, and ensure everything displays correctly before finalizing.",
      duration: 11000,
      target: '.memoir-preview',
      action: 'highlight',
      tooltip: "Preview your memoir as beneficiaries will see it"
    },
    {
      id: 'memoir-updates',
      text: "You can update your memoir anytime while you're alive. Add new memories, update advice, or record new messages as your life continues and wisdom grows.",
      duration: 12000,
      target: '.memoir-update-options',
      action: 'highlight',
      tooltip: "Keep your memoir current with regular updates"
    },
    {
      id: 'memoir-backup',
      text: "Download backups of your memoir for safekeeping. While it's stored securely on HEIR, having personal copies ensures your memories are preserved regardless.",
      duration: 11000,
      target: '.memoir-backup-options',
      action: 'highlight',
      tooltip: "Backup your memoir for extra security"
    },
    {
      id: 'memoir-complete',
      text: "Your digital memoir is a beautiful gift to your beneficiaries. It transforms inheritance from just financial transfer into a lasting connection across generations. Well done!",
      duration: 12000,
      target: '.memoir-save-button',
      action: 'pulse',
      tooltip: "Save your memoir and continue building your legacy"
    }
  ]
};