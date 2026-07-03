"use client";
import { Badge } from "@/components/ui/badge";
import React, { useState, useEffect, useCallback } from "react";
import { useCreateChatClient } from "stream-chat-react";
import {
  useCallStateHooks,
  useCall,
  StreamTheme,
  SpeakerLayout,
  CallingState,
  CallControls,
} from "@stream-io/video-react-sdk";
import { Sparkles, Loader2 } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { MessageSquare } from "lucide-react";
import {
  Chat,
  Channel,
  MessageList,
  MessageInput,
  Window,
} from "stream-chat-react";
//import "@stream-chat-react/dist/css/index.css";
//import "@stream-io/video-react-sdk/dist/css/index.css";
//import{Loader2,MessageSquare}from"lucide-react";
import "stream-chat-react/dist/css/v2/index.css";
import AIQuestionsPanel from "./AIQuestionsPanel";

const CallUI = ({
  callId,
  isInterviewer,
  booking,
  onLeave,
  apiKey,
  token,
  currentUser,
}) => {
  const { useCallCallingState } = useCallStateHooks();
  const call = useCall();
  //test

  //end
  const callingState = useCallCallingState();

  //const [activeTab, setActiveTab] = useState("chat");

  const handleLeave = useCallback(async () => {
    try {
      if (call) {
        const isRecording = call.state?.recording;
        if (isRecording) {
          await call.stopRecording().catch(() => {});
        }
        await call.leave().catch(() => {});
      }
    } finally {
      onLeave();
    }
  }, [call, onLeave]);

  const chatClient = useCreateChatClient({
    apiKey,
    tokenOrProvider: token,
    userData: {
      id: currentUser.id,
      name: currentUser.name,
      image: currentUser.imageUrl,
    },
  });

  const [chatChannel, setChatChannel] = useState(null);
  useEffect(() => {
    if (!chatClient) return;

    const channel = chatClient.channel("messaging", callId, {
      name: "Interview Chat",
      members: [
        booking.interviewer.clerkUserId,
        booking.interviewee.clerkUserId,
      ],
    });
    channel
      .watch()
      .then(() => setChatChannel(channel))
      .catch(console.error);
    return () => {
      channel.stopWatching().catch(() => {});
    };
  }, [chatClient, callId, booking]);
  if (callingState === CallingState.LEFT) {
    return (
      <div className="min-h-screen bg-[#0a0a0b] flex flex-col items-center justify-center gap-3">
        <p className="text-stone-400 text-sm">Leaving call…</p>
      </div>
    );
  }

  console.log("Booking:", booking);
  console.log("Booking categories:", booking.categories);

  return (
    <div className="min-h-[92vh] bg-[#0a0a0b] flex flex-col overflow-hidden">
      {/* Top bar */}
      <div className="flex items-center justify-between px-6 py-3 border-b border-white/8 shrink-0">
        <div className="flex items-center gap-2">
          <Badge
            variant="outline"
            className="border-white/10 text-stone-500 text-xs"
          >
            {booking.interviewer.name}
            <span className="text-stone-700 mx-1.5">×</span>
            {booking.interviewee.name}
          </Badge>
          {isInterviewer && (
            <Badge
              variant="outline"
              className="border-amber-400/20 bg-amber-400/5 text-amber-400 text-xs"
            >
              Interviewer
            </Badge>
          )}
        </div>
      </div>

      {/* Body: video + side panel */}
      <div className="flex flex-1 min-h-0">
        {/* ── LEFT: Video ── */}
        <div className="flex flex-col flex-1 min-w-0">
          <StreamTheme>
            <SpeakerLayout participantBarPosition="bottom" />
            <CallControls onLeave={handleLeave} />
          </StreamTheme>
        </div>

        <div className="w-80 shrink-0 flex flex-col border-l border-white/8 bg-[#0a0a0b]">
          <Tabs defaultValue="chat" className="h-full">
            <TabsList variant="line" className="w-full">
              <TabsTrigger value="chat" className={"w-1/2 h-6 py-2"}>
                <MessageSquare size={13} />
                Chat
              </TabsTrigger>
              {
                /*isInterviewer*/ true && (
                  <TabsTrigger value="questions" className={"w-1/2 h-6 py-2"}>
                    {" "}
                    <Sparkles size={13} />
                    AI Questions
                  </TabsTrigger>
                )
              }
            </TabsList>
            <TabsContent value="chat">
              {chatClient && chatChannel ? (
                <Chat client={chatClient} theme="str-chat__theme-dark">
                  <Channel channel={chatChannel}>
                    <Window>
                      <MessageList />
                      <MessageInput focus />
                    </Window>
                  </Channel>
                </Chat>
              ) : (
                <div className="flex items-center justify-center h-full">
                  <Loader2 size={18} className=" text-stone-600 animate-spin" />
                </div>
              )}
            </TabsContent>
            <TabsContent value="questions">
              <AIQuestionsPanel categories={booking.categories} />
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
};

export default CallUI;
