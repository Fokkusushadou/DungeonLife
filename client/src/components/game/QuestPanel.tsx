import { useQuery } from "@tanstack/react-query";
import type { Quest, QuestProgress } from "@shared/schema";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { Scroll, Clock, Target, Award, MapPin } from "lucide-react";

interface QuestPanelProps {
  activeQuest?: QuestProgress & { quest: Quest };
  expanded?: boolean;
}

export default function QuestPanel({ activeQuest, expanded = false }: QuestPanelProps) {
  const { data: availableQuests } = useQuery({
    queryKey: ["/api/quests"],
    retry: false,
  });

  if (expanded) {
    return (
      <div className="space-y-6">
        {/* Active Quests */}
        {activeQuest && (
          <Card className="bg-stone-gray border-quest-gold">
            <CardHeader>
              <CardTitle className="font-pixel text-sm text-quest-gold flex items-center">
                <Target className="w-4 h-4 mr-2" />
                Active Quest
              </CardTitle>
            </CardHeader>
            <CardContent>
              <QuestCard quest={activeQuest.quest} progress={activeQuest} />
            </CardContent>
          </Card>
        )}

        {/* Available Quests */}
        <Card className="bg-stone-gray border-saddle-brown">
          <CardHeader>
            <CardTitle className="font-pixel text-sm text-quest-gold flex items-center">
              <Scroll className="w-4 h-4 mr-2" />
              Available Quests
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {availableQuests && availableQuests.length > 0 ? (
                availableQuests.map((quest: Quest) => (
                  <QuestCard key={quest.id} quest={quest} />
                ))
              ) : (
                <p className="text-saddle-brown text-center py-4">
                  No quests available at this time
                </p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Compact view for sidebar
  if (!activeQuest) {
    return (
      <div className="parchment-bg p-3 rounded-lg flex-1">
        <h4 className="font-pixel text-xs text-shadow-black mb-2">Active Quest</h4>
        <div className="text-center py-4">
          <Scroll className="w-8 h-8 text-saddle-brown mx-auto mb-2 opacity-50" />
          <p className="text-xs text-saddle-brown">No active quest</p>
        </div>
      </div>
    );
  }

  return (
    <div className="parchment-bg p-3 rounded-lg flex-1">
      <h4 className="font-pixel text-xs text-shadow-black mb-2">Active Quest</h4>
      <div className="text-xs space-y-2">
        <h5 className="font-medium text-blood-red">{activeQuest.quest.title}</h5>
        <p className="text-saddle-brown text-xs leading-relaxed line-clamp-3">
          {activeQuest.quest.description}
        </p>
        
        {/* Quest Progress */}
        {activeQuest.progress && typeof activeQuest.progress === 'object' && (
          <div className="space-y-2">
            {Object.entries(activeQuest.progress).map(([key, value], index) => (
              <div key={index}>
                <div className="flex justify-between items-center">
                  <span className="text-xs capitalize">{key.replace(/_/g, ' ')}:</span>
                  <span className="font-medium">{String(value)}</span>
                </div>
              </div>
            ))}
          </div>
        )}
        
        {/* Simple progress bar */}
        <div className="mt-2">
          <div className="w-full bg-stone-gray h-2 rounded border border-saddle-brown">
            <div 
              className="exp-bar h-full rounded transition-all duration-300" 
              style={{ width: '60%' }} // Would calculate based on actual progress
            />
          </div>
        </div>
      </div>
    </div>
  );
}

interface QuestCardProps {
  quest: Quest;
  progress?: QuestProgress;
}

function QuestCard({ quest, progress }: QuestCardProps) {
  const getQuestTypeColor = (type: string) => {
    switch (type) {
      case 'daily':
        return 'bg-quest-gold text-shadow-black';
      case 'weekly':
        return 'bg-quest-silver text-shadow-black';
      case 'monthly':
        return 'bg-magic-indigo text-white';
      case 'side':
        return 'bg-quest-copper text-shadow-black';
      default:
        return 'bg-stone-gray text-parchment';
    }
  };

  const getDifficultyStars = (difficulty: number) => {
    return '★'.repeat(Math.min(difficulty, 5)) + '☆'.repeat(Math.max(0, 5 - difficulty));
  };

  return (
    <div className="bg-shadow-black p-4 rounded border border-quest-gold">
      <div className="flex justify-between items-start mb-3">
        <div className="flex-1">
          <div className="flex items-center space-x-2 mb-1">
            <h4 className="font-pixel text-sm text-quest-gold">{quest.title}</h4>
            <Badge className={`text-xs font-pixel ${getQuestTypeColor(quest.type)}`}>
              {quest.type}
            </Badge>
          </div>
          <div className="flex items-center space-x-4 text-xs text-quest-silver mb-2">
            <span className="flex items-center">
              <Target className="w-3 h-3 mr-1" />
              {getDifficultyStars(quest.difficulty)}
            </span>
            {quest.location && (
              <span className="flex items-center">
                <MapPin className="w-3 h-3 mr-1" />
                {quest.location}
              </span>
            )}
            {quest.expiresAt && (
              <span className="flex items-center">
                <Clock className="w-3 h-3 mr-1" />
                Expires: {new Date(quest.expiresAt).toLocaleDateString()}
              </span>
            )}
          </div>
        </div>
      </div>

      <p className="text-sm text-parchment mb-4 leading-relaxed">
        {quest.description}
      </p>

      {/* Objectives */}
      {quest.objectives && Array.isArray(quest.objectives) && (
        <div className="mb-4">
          <h5 className="font-pixel text-xs text-quest-silver mb-2">Objectives:</h5>
          <ul className="space-y-1">
            {quest.objectives.map((objective: any, index: number) => (
              <li key={index} className="text-xs text-parchment flex items-center">
                <span className="w-4 h-4 border border-quest-gold rounded-sm mr-2 flex items-center justify-center">
                  {progress && objective.completed ? '✓' : ''}
                </span>
                {objective.description || objective}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Rewards */}
      {quest.rewards && (
        <div className="mb-4">
          <h5 className="font-pixel text-xs text-quest-silver mb-2 flex items-center">
            <Award className="w-3 h-3 mr-1" />
            Rewards:
          </h5>
          <div className="flex flex-wrap gap-2">
            {Array.isArray(quest.rewards) ? (
              quest.rewards.map((reward: any, index: number) => (
                <Badge key={index} variant="outline" className="text-xs">
                  {reward.type}: {reward.amount}
                </Badge>
              ))
            ) : (
              <span className="text-xs text-quest-gold">
                {String(quest.rewards)}
              </span>
            )}
          </div>
        </div>
      )}

      {/* Progress Bar for Active Quests */}
      {progress && (
        <div className="mb-4">
          <div className="flex justify-between items-center mb-1">
            <span className="text-xs text-quest-silver">Progress</span>
            <span className="text-xs text-quest-gold">
              {progress.status === 'completed' ? 'Completed' : 'In Progress'}
            </span>
          </div>
          <Progress 
            value={progress.status === 'completed' ? 100 : 60} // Would calculate actual progress
            className="h-2"
          />
        </div>
      )}

      {/* Action Button */}
      {!progress && (
        <Button className="w-full retro-button font-pixel text-xs text-quest-gold hover:text-white">
          Accept Quest
        </Button>
      )}
    </div>
  );
}
