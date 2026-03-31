import { supabase } from '../lib/supabase';
import { NotificationService } from './notificationService';

/**
 * GROUP TRIP PLANNING SERVICE
 * Coordinate travel with friends and family
 * Split costs, vote on destinations, and collaborate on itineraries
 */

interface GroupTrip {
  id: string;
  name: string;
  destination?: string;
  start_date?: string;
  end_date?: string;
  creator_id: string;
  members: string[];
  status: 'planning' | 'voting' | 'booked' | 'completed' | 'cancelled';
}

interface GroupMember {
  user_id: string;
  role: 'creator' | 'admin' | 'member';
  joined_at: string;
  contribution: number;
}

interface DestinationVote {
  destination: string;
  property_id?: string;
  votes: string[]; // user_ids
  proposed_by: string;
}

export class GroupTripService {
  // Create group trip
  static async createGroupTrip(
    creatorId: string,
    tripName: string,
    invitedUserIds: string[] = []
  ): Promise<string | null> {
    try {
      const { data: trip } = await supabase
        .from('group_trips')
        .insert({
          name: tripName,
          creator_id: creatorId,
          status: 'planning',
          created_at: new Date().toISOString(),
        })
        .select()
        .single();

      if (!trip) return null;

      // Add creator as admin
      await this.addMember(trip.id, creatorId, 'creator');

      // Send invitations
      for (const userId of invitedUserIds) {
        await this.inviteMember(trip.id, userId, creatorId);
      }

      return trip.id;
    } catch (error) {
      console.error('Error creating group trip:', error);
      return null;
    }
  }

  // Invite member to group trip
  static async inviteMember(groupTripId: string, userId: string, invitedBy: string) {
    try {
      // Create invitation
      await supabase.from('group_trip_invitations').insert({
        group_trip_id: groupTripId,
        user_id: userId,
        invited_by: invitedBy,
        status: 'pending',
        created_at: new Date().toISOString(),
      });

      // Send notification
      const { data: trip } = await supabase
        .from('group_trips')
        .select('name')
        .eq('id', groupTripId)
        .single();

      await NotificationService.sendNotification(
        userId,
        '🎉 Group Trip Invitation',
        `You've been invited to join "${trip?.name}" trip!`,
        {
          type: 'group_trip_invitation',
          group_trip_id: groupTripId,
        }
      );
    } catch (error) {
      console.error('Error inviting member:', error);
    }
  }

  // Accept invitation
  static async acceptInvitation(groupTripId: string, userId: string) {
    try {
      // Update invitation
      await supabase
        .from('group_trip_invitations')
        .update({ status: 'accepted' })
        .eq('group_trip_id', groupTripId)
        .eq('user_id', userId);

      // Add as member
      await this.addMember(groupTripId, userId, 'member');

      // Notify group
      await this.notifyGroup(
        groupTripId,
        'New Member Joined',
        `A new member has joined the trip!`,
        { type: 'member_joined', user_id: userId }
      );
    } catch (error) {
      console.error('Error accepting invitation:', error);
    }
  }

  // Add member
  private static async addMember(
    groupTripId: string,
    userId: string,
    role: 'creator' | 'admin' | 'member'
  ) {
    try {
      await supabase.from('group_trip_members').insert({
        group_trip_id: groupTripId,
        user_id: userId,
        role: role,
        contribution: 0,
        joined_at: new Date().toISOString(),
      });
    } catch (error) {
      console.error('Error adding member:', error);
    }
  }

  // Propose destination
  static async proposeDestination(
    groupTripId: string,
    userId: string,
    destination: string,
    propertyId?: string
  ) {
    try {
      const { data: proposal } = await supabase
        .from('destination_proposals')
        .insert({
          group_trip_id: groupTripId,
          destination: destination,
          property_id: propertyId,
          proposed_by: userId,
          votes: [userId], // Auto-vote for your own proposal
          created_at: new Date().toISOString(),
        })
        .select()
        .single();

      // Notify group
      await this.notifyGroup(
        groupTripId,
        '📍 New Destination Proposed',
        `${destination} has been proposed. Cast your vote!`,
        {
          type: 'destination_proposed',
          proposal_id: proposal.id,
          destination: destination,
        }
      );
    } catch (error) {
      console.error('Error proposing destination:', error);
    }
  }

  // Vote for destination
  static async voteForDestination(proposalId: string, userId: string) {
    try {
      const { data: proposal } = await supabase
        .from('destination_proposals')
        .select('*')
        .eq('id', proposalId)
        .single();

      if (!proposal) return;

      const votes = proposal.votes || [];
      if (!votes.includes(userId)) {
        votes.push(userId);

        await supabase
          .from('destination_proposals')
          .update({ votes: votes })
          .eq('id', proposalId);

        // Check if majority reached
        await this.checkVotingComplete(proposal.group_trip_id);
      }
    } catch (error) {
      console.error('Error voting:', error);
    }
  }

  // Check if voting is complete
  private static async checkVotingComplete(groupTripId: string) {
    try {
      const { data: members } = await supabase
        .from('group_trip_members')
        .select('user_id')
        .eq('group_trip_id', groupTripId);

      const { data: proposals } = await supabase
        .from('destination_proposals')
        .select('*')
        .eq('group_trip_id', groupTripId);

      if (!members || !proposals) return;

      const memberCount = members.length;
      const majorityNeeded = Math.ceil(memberCount / 2);

      // Find proposal with majority
      const winningProposal = proposals.find(
        (p: any) => p.votes.length >= majorityNeeded
      );

      if (winningProposal) {
        // Update trip with winning destination
        await supabase
          .from('group_trips')
          .update({
            destination: winningProposal.destination,
            property_id: winningProposal.property_id,
            status: 'booked',
          })
          .eq('id', groupTripId);

        // Notify group
        await this.notifyGroup(
          groupTripId,
          '🎉 Destination Decided!',
          `The group has chosen: ${winningProposal.destination}`,
          {
            type: 'destination_decided',
            destination: winningProposal.destination,
          }
        );
      }
    } catch (error) {
      console.error('Error checking voting:', error);
    }
  }

  // Split costs among members
  static async splitCosts(
    groupTripId: string,
    totalCost: number
  ): Promise<{ [userId: string]: number }> {
    try {
      const { data: members } = await supabase
        .from('group_trip_members')
        .select('user_id')
        .eq('group_trip_id', groupTripId);

      if (!members || members.length === 0) return {};

      const costPerPerson = totalCost / members.length;
      const splits: { [userId: string]: number } = {};

      members.forEach((member: any) => {
        splits[member.user_id] = Math.round(costPerPerson * 100) / 100;
      });

      // Store split information
      await supabase.from('cost_splits').insert({
        group_trip_id: groupTripId,
        total_cost: totalCost,
        splits: splits,
        created_at: new Date().toISOString(),
      });

      // Notify each member of their share
      for (const [userId, amount] of Object.entries(splits)) {
        await NotificationService.sendNotification(
          userId,
          '💰 Your Trip Share',
          `Your share for the group trip is $${amount}`,
          {
            type: 'cost_split',
            group_trip_id: groupTripId,
            amount: amount,
          }
        );
      }

      return splits;
    } catch (error) {
      console.error('Error splitting costs:', error);
      return {};
    }
  }

  // Record member payment
  static async recordPayment(
    groupTripId: string,
    userId: string,
    amount: number,
    paymentIntentId: string
  ) {
    try {
      await supabase.from('group_trip_payments').insert({
        group_trip_id: groupTripId,
        user_id: userId,
        amount: amount,
        payment_intent_id: paymentIntentId,
        status: 'completed',
        paid_at: new Date().toISOString(),
      });

      // Update member contribution
      await supabase
        .from('group_trip_members')
        .update({
          contribution: amount,
        })
        .eq('group_trip_id', groupTripId)
        .eq('user_id', userId);

      // Check if all payments received
      await this.checkAllPaymentsReceived(groupTripId);
    } catch (error) {
      console.error('Error recording payment:', error);
    }
  }

  // Check if all payments received
  private static async checkAllPaymentsReceived(groupTripId: string) {
    try {
      const { data: splits } = await supabase
        .from('cost_splits')
        .select('splits, total_cost')
        .eq('group_trip_id', groupTripId)
        .order('created_at', { ascending: false })
        .limit(1)
        .single();

      const { data: payments } = await supabase
        .from('group_trip_payments')
        .select('amount')
        .eq('group_trip_id', groupTripId)
        .eq('status', 'completed');

      if (!splits || !payments) return;

      const totalPaid = payments.reduce((sum: number, p: any) => sum + p.amount, 0);

      if (totalPaid >= splits.total_cost) {
        // All payments received
        await this.notifyGroup(
          groupTripId,
          '✅ Trip Fully Funded!',
          'All members have paid their share. Your trip is confirmed!',
          { type: 'fully_funded' }
        );

        await supabase
          .from('group_trips')
          .update({ payment_status: 'complete' })
          .eq('id', groupTripId);
      }
    } catch (error) {
      console.error('Error checking payments:', error);
    }
  }

  // Add item to shared itinerary
  static async addItineraryItem(
    groupTripId: string,
    userId: string,
    title: string,
    description: string,
    scheduledFor?: string
  ) {
    try {
      await supabase.from('group_itinerary').insert({
        group_trip_id: groupTripId,
        added_by: userId,
        title: title,
        description: description,
        scheduled_for: scheduledFor,
        created_at: new Date().toISOString(),
      });

      await this.notifyGroup(
        groupTripId,
        '📅 Itinerary Updated',
        `New activity added: ${title}`,
        { type: 'itinerary_updated' }
      );
    } catch (error) {
      console.error('Error adding itinerary item:', error);
    }
  }

  // Get group trip details
  static async getGroupTrip(groupTripId: string): Promise<GroupTrip | null> {
    try {
      const { data: trip } = await supabase
        .from('group_trips')
        .select('*, group_trip_members(user_id)')
        .eq('id', groupTripId)
        .single();

      if (!trip) return null;

      return {
        id: trip.id,
        name: trip.name,
        destination: trip.destination,
        start_date: trip.start_date,
        end_date: trip.end_date,
        creator_id: trip.creator_id,
        members: trip.group_trip_members.map((m: any) => m.user_id),
        status: trip.status,
      };
    } catch (error) {
      console.error('Error getting group trip:', error);
      return null;
    }
  }

  // Notify all group members
  private static async notifyGroup(
    groupTripId: string,
    title: string,
    message: string,
    data?: any
  ) {
    try {
      const { data: members } = await supabase
        .from('group_trip_members')
        .select('user_id')
        .eq('group_trip_id', groupTripId);

      if (!members) return;

      for (const member of members) {
        await NotificationService.sendNotification(
          member.user_id,
          title,
          message,
          { ...data, group_trip_id: groupTripId }
        );
      }
    } catch (error) {
      console.error('Error notifying group:', error);
    }
  }

  // Leave group trip
  static async leaveGroup(groupTripId: string, userId: string) {
    try {
      await supabase
        .from('group_trip_members')
        .delete()
        .eq('group_trip_id', groupTripId)
        .eq('user_id', userId);

      await this.notifyGroup(
        groupTripId,
        'Member Left',
        'A member has left the trip',
        { type: 'member_left', user_id: userId }
      );
    } catch (error) {
      console.error('Error leaving group:', error);
    }
  }
}
