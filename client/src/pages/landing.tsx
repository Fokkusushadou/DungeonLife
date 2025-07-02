import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Sword, Shield, Users, Map, Gem, Hammer } from "lucide-react";

export default function Landing() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-shadow-black via-stone-gray to-shadow-black text-parchment">
      <div className="container mx-auto px-4 py-16">
        {/* Hero Section */}
        <div className="text-center mb-16">
          <h1 className="font-pixel text-4xl md:text-6xl mb-6 text-quest-gold">
            D&D AR Quest
          </h1>
          <p className="text-xl md:text-2xl mb-8 text-quest-silver">
            Embark on epic adventures in the real world
          </p>
          <p className="text-lg mb-12 max-w-3xl mx-auto">
            Experience Dungeons & Dragons 3.5 like never before with our immersive AR GPS game. 
            Create characters, explore locations, fight monsters, craft items, and build guilds 
            with friends in the real world around you.
          </p>
          
          <Button 
            onClick={() => window.location.href = '/api/login'}
            className="retro-button font-pixel text-lg px-8 py-4 text-quest-gold hover:text-white"
          >
            Begin Your Adventure
          </Button>
        </div>

        {/* Features Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mb-16">
          <Card className="parchment-bg">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 font-pixel text-shadow-black">
                <Sword className="w-6 h-6 text-blood-red" />
                Real-World Combat
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-saddle-brown">
                Battle monsters that spawn at real GPS locations using D&D 3.5 combat rules. 
                Roll dice, use abilities, and gain experience as you explore.
              </p>
            </CardContent>
          </Card>

          <Card className="parchment-bg">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 font-pixel text-shadow-black">
                <Users className="w-6 h-6 text-magic-indigo" />
                Guild System
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-saddle-brown">
                Create or join guilds with friends. Establish territories, 
                share resources, and work together on epic quests and raids.
              </p>
            </CardContent>
          </Card>

          <Card className="parchment-bg">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 font-pixel text-shadow-black">
                <Hammer className="w-6 h-6 text-quest-copper" />
                Crafting & Economy
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-saddle-brown">
                Master crafting skills like smithing, alchemy, and cooking. 
                Harvest materials from monsters and resource nodes to create powerful items.
              </p>
            </CardContent>
          </Card>

          <Card className="parchment-bg">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 font-pixel text-shadow-black">
                <Shield className="w-6 h-6 text-quest-silver" />
                Pet & Followers
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-saddle-brown">
                Tame pets and recruit followers to aid your adventures. 
                Build leadership skills to command larger groups and expand your home base.
              </p>
            </CardContent>
          </Card>

          <Card className="parchment-bg">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 font-pixel text-shadow-black">
                <Map className="w-6 h-6 text-dark-forest" />
                Location-Based Play
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-saddle-brown">
                Discover dungeons, taverns, shops, and resource nodes at real-world locations. 
                Each area offers unique opportunities and challenges.
              </p>
            </CardContent>
          </Card>

          <Card className="parchment-bg">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 font-pixel text-shadow-black">
                <Gem className="w-6 h-6 text-quest-gold" />
                No Microtransactions
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-saddle-brown">
                Earn all currency and items through gameplay. No pay-to-win mechanics - 
                success comes from skill, strategy, and dedication.
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Call to Action */}
        <div className="text-center">
          <h2 className="font-pixel text-2xl md:text-3xl mb-6 text-quest-gold">
            Ready to Start Your Quest?
          </h2>
          <p className="text-lg mb-8 max-w-2xl mx-auto">
            Join thousands of adventurers already exploring the world. 
            Create your character and begin your legendary journey today.
          </p>
          
          <Button 
            onClick={() => window.location.href = '/api/login'}
            className="retro-button font-pixel text-lg px-8 py-4 text-quest-gold hover:text-white"
          >
            Start Playing Now
          </Button>
        </div>
      </div>
    </div>
  );
}
