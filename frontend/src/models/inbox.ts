export type InboxMessage = {
  id: string;
  title: string;
  content: string;
  isNew: boolean;
};

export type RawInboxMessage = {
  id: number;
  type: string;
  content: string;
  seen: boolean;
  createdAt: string;
};
