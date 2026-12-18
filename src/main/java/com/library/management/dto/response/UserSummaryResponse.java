package com.library.management.dto.response;

public class UserSummaryResponse {

    private long totalUsers;
    private long admins;
    private long librarians;
    private long members;

    public long getTotalUsers() {
        return totalUsers;
    }

    public void setTotalUsers(long totalUsers) {
        this.totalUsers = totalUsers;
    }

    public long getAdmins() {
        return admins;
    }

    public void setAdmins(long admins) {
        this.admins = admins;
    }

    public long getLibrarians() {
        return librarians;
    }

    public void setLibrarians(long librarians) {
        this.librarians = librarians;
    }

    public long getMembers() {
        return members;
    }

    public void setMembers(long members) {
        this.members = members;
    }
}
